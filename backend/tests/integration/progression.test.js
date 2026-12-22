const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout, assign } = require('../helpers');
const MailService = require('../../src/services/mailService');
const InactivityService = require('../../src/services/inactivityService');
const pool = require('../../src/config/database');

const suggestions = (student, workoutId) => api('GET', `/api/executions/suggestions/${workoutId}`, { token: student.token });

/** Executa e finaliza um treino registrando as séries [[carga, reps], ...] no exercício. */
async function train(student, workout, exercise, sets) {
  const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
  const id = started.data.execution.id;
  for (let i = 0; i < sets.length; i++) {
    await api('POST', `/api/executions/${id}/record`, {
      token: student.token,
      body: { exercise_id: exercise.id, series_done: i + 1, reps_done: sets[i][1], load: sets[i][0] },
    });
  }
  await api('POST', `/api/executions/${id}/finish`, { token: student.token });
  return id;
}

describe('progressão automática', () => {
  let personal;

  before(async () => {
    await startServer();
    personal = await registerPersonal('Carlos Lima');
  });
  after(stopServer);

  const setup = async (exercises = [{ name: 'Supino reto', min_series: 3, min_reps: 10 }]) => {
    const student = await registerStudent('Aluno');
    await link(student, personal);
    const created = await createWorkout(personal, { exercises });
    return { student, workout: created.workout, exercises: created.exercises };
  };

  describe('passo de progressão no exercício', () => {
    it('aceita criar com passo, editar e limpar (volta ao automático)', async () => {
      const { workout, exercises } = await setup([{ name: 'Supino', min_series: 3, min_reps: 10, progression_step: 5 }]);
      assert.equal(exercises[0].progression_step, 5);

      const url = `/api/exercises/${exercises[0].id}`;
      assert.equal((await api('PUT', url, { token: personal.token, body: { progression_step: 1.25 } })).data.progression_step, 1.25);
      assert.equal((await api('PUT', url, { token: personal.token, body: { progression_step: 0 } })).data.progression_step, 0);
      assert.equal((await api('PUT', url, { token: personal.token, body: { progression_step: null } })).data.progression_step, null);
    });

    it('rejeita passo negativo, acima de 50 e em item de cardio', async () => {
      const { workout, exercises } = await setup();
      const url = `/api/workouts/${workout.id}/exercises`;
      for (const progression_step of [-1, 51, 'abc']) {
        assert.equal((await api('POST', url, { token: personal.token, body: { name: 'X', min_series: 3, min_reps: 10, progression_step } })).status, 400, String(progression_step));
        assert.equal((await api('PUT', `/api/exercises/${exercises[0].id}`, { token: personal.token, body: { progression_step } })).status, 400);
      }
      const cardio = await api('POST', url, { token: personal.token, body: { type: 'cardio', name: 'Esteira', duration_min: 20, progression_step: 2 } });
      assert.equal(cardio.status, 400);
    });

    it('sem passo definido vem null (automático)', async () => {
      const { exercises } = await setup();
      assert.equal(exercises[0].progression_step, null);
    });
  });

  describe('sugestão de meta', () => {
    it('só aluno vinculado ao treino ativo acessa; anônimo e personal não', async () => {
      const { student, workout } = await setup();
      const stranger = await registerStudent('Estranho');
      assert.equal((await api('GET', `/api/executions/suggestions/${workout.id}`)).status, 401);
      assert.equal((await api('GET', `/api/executions/suggestions/${workout.id}`, { token: personal.token })).status, 401);
      assert.equal((await suggestions(stranger, workout.id)).status, 404);
      assert.equal((await suggestions(student, 99999999)).status, 404);
      assert.equal((await api('GET', '/api/executions/suggestions/abc', { token: student.token })).status, 400);
      assert.equal((await suggestions(student, workout.id)).status, 200);
    });

    it('sem histórico: sem sugestão e sem séries anteriores', async () => {
      const { student, workout, exercises } = await setup();
      const res = await suggestions(student, workout.id);
      assert.deepEqual(res.data, [{ exercise_id: exercises[0].id, last_sets: [], suggestion: null }]);
    });

    it('bateu a meta → sugere aumentar; devolve as séries anteriores na ordem', async () => {
      const { student, workout, exercises } = await setup();
      await train(student, workout, exercises[0], [[40, 10], [40, 11], [40, 10]]);
      const [item] = (await suggestions(student, workout.id)).data;
      assert.deepEqual(item.last_sets, [{ load: 40, reps: 10 }, { load: 40, reps: 11 }, { load: 40, reps: 10 }]);
      assert.deepEqual(item.suggestion, { action: 'increase', load: 42.5, reps: 10, last_load: 40, last_reps: 11 });
    });

    it('não bateu → repete; usa sempre o treino mais recente', async () => {
      const { student, workout, exercises } = await setup();
      await train(student, workout, exercises[0], [[40, 10], [40, 10], [40, 10]]);
      await train(student, workout, exercises[0], [[42.5, 10], [42.5, 7], [42.5, 6]]);
      const [item] = (await suggestions(student, workout.id)).data;
      assert.equal(item.suggestion.action, 'repeat');
      assert.equal(item.suggestion.load, 42.5);
    });

    it('treino em andamento (não finalizado) não conta', async () => {
      const { student, workout, exercises } = await setup();
      const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
      await api('POST', `/api/executions/${started.data.execution.id}/record`, { token: student.token, body: { exercise_id: exercises[0].id, series_done: 1, reps_done: 10, load: 50 } });
      assert.equal((await suggestions(student, workout.id)).data[0].suggestion, null);
    });

    it('respeita o passo do personal e a opção "sem sugestão"', async () => {
      const { student, workout, exercises } = await setup([
        { name: 'A', min_series: 2, min_reps: 8, progression_step: 5 },
        { name: 'B', min_series: 2, min_reps: 8, progression_step: 0 },
      ]);
      const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
      for (const ex of exercises) {
        for (const n of [1, 2]) await api('POST', `/api/executions/${started.data.execution.id}/record`, { token: student.token, body: { exercise_id: ex.id, series_done: n, reps_done: 8, load: 30 } });
      }
      await api('POST', `/api/executions/${started.data.execution.id}/finish`, { token: student.token });
      const data = (await suggestions(student, workout.id)).data;
      assert.equal(data[0].suggestion.load, 35);
      assert.equal(data[1].suggestion, null, 'passo 0: sem sugestão');
      assert.equal(data[1].last_sets.length, 2, 'mas as séries anteriores continuam');
    });

    it('histórico de um aluno não vaza para outro', async () => {
      const a = await setup();
      const b = await registerStudent('Outro Aluno');
      await link(b, personal);
      await train(a.student, a.workout, a.exercises[0], [[60, 10], [60, 10], [60, 10]]);
      const data = (await suggestions(b, a.workout.id)).data;
      assert.deepEqual(data[0].last_sets, []);
      assert.equal(data[0].suggestion, null);
    });

    it('cardio não entra nas sugestões', async () => {
      const { student, workout } = await setup();
      await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { type: 'cardio', name: 'Esteira', duration_min: 15 } });
      assert.equal((await suggestions(student, workout.id)).data.length, 1);
    });
  });

  describe('aviso de aluno parado', () => {
    // Recua o vínculo e as atribuições de treino do aluno: quem nunca treinou conta a partir do mais recente dos dois
    const backdateLink = async (student, days) => {
      await pool.execute('UPDATE personal_student SET linked_at = DATE_SUB(NOW(), INTERVAL ? DAY) WHERE student_id = ?', [days, student.student.id]);
      await pool.execute('UPDATE workout_students SET assigned_at = DATE_SUB(NOW(), INTERVAL ? DAY) WHERE student_id = ?', [days, student.student.id]);
    };
    const notes = async (user, type) => (await api('GET', '/api/notifications', { token: user.token })).data.items.filter((n) => n.type === type);

    it('avisa personal (no app) e aluno (no app e e-mail) uma única vez, mesmo rodando de novo', async () => {
      const p = await registerPersonal('Personal Parado');
      const student = await registerStudent('Bia Parada');
      await link(student, p);
      await createWorkout(p, { exercises: [{ name: 'Supino', min_series: 3, min_reps: 10 }] });
      await backdateLink(student, 10);

      const mailsBefore = MailService.getOutbox().filter((m) => m.to === student.email).length;
      await InactivityService.run({ days: 7 });
      await InactivityService.run({ days: 7 });

      const forPersonal = await notes(p, 'student_inactive');
      assert.equal(forPersonal.length, 1, 'sem repetir');
      assert.match(forPersonal[0].title, /Bia Parada está parado/);
      assert.match(forPersonal[0].body, /10 dias/);
      assert.equal(forPersonal[0].link, `/alunos/${student.student.id}`);

      const forStudent = await notes(student, 'inactivity_reminder');
      assert.equal(forStudent.length, 1);
      const mails = MailService.getOutbox().filter((m) => m.to === student.email);
      assert.equal(mails.length - mailsBefore, 1, 'um e-mail');
      assert.match(mails[mails.length - 1].subject, /voltar a treinar/);
    });

    it('quem treinou há pouco não é avisado', async () => {
      const p = await registerPersonal('Personal Ativo');
      const student = await registerStudent('Ativo');
      await link(student, p);
      const { workout, exercises } = await createWorkout(p, { exercises: [{ name: 'Supino', min_series: 1, min_reps: 5 }] });
      await backdateLink(student, 30);
      await train(student, workout, exercises[0], [[20, 5]]);

      await InactivityService.run({ days: 7 });
      assert.equal((await notes(p, 'student_inactive')).length, 0);
      assert.equal((await notes(student, 'inactivity_reminder')).length, 0);
    });

    it('conta a partir do último treino: treinou há 9 dias → avisa; vínculo recente sem treino → não', async () => {
      const p = await registerPersonal('Personal Misto');
      const old = await registerStudent('Treinou Antes');
      const fresh = await registerStudent('Recém Chegado');
      await link(old, p);
      await link(fresh, p);
      const { workout, exercises } = await createWorkout(p, { exercises: [{ name: 'Supino', min_series: 1, min_reps: 5 }] });
      const id = await train(old, workout, exercises[0], [[20, 5]]);
      await pool.execute('UPDATE workout_executions SET executed_at = DATE_SUB(NOW(), INTERVAL 9 DAY) WHERE id = ?', [id]);
      await backdateLink(old, 40);

      await InactivityService.run({ days: 7 });
      const alerts = await notes(p, 'student_inactive');
      assert.equal(alerts.length, 1);
      assert.match(alerts[0].title, /Treinou Antes/);
      assert.match(alerts[0].body, /9 dias/);
      assert.equal((await notes(fresh, 'inactivity_reminder')).length, 0);
    });

    it('sem treino ativo do personal ninguém é avisado', async () => {
      const p = await registerPersonal('Personal Sem Treino');
      const student = await registerStudent('Sem Treino');
      await link(student, p);
      await backdateLink(student, 20);
      const { workout } = await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }] });
      await api('PATCH', `/api/workouts/${workout.id}/status`, { token: p.token, body: { status: 'inactive' } });

      await InactivityService.run({ days: 7 });
      assert.equal((await notes(p, 'student_inactive')).length, 0);
      assert.equal((await notes(student, 'inactivity_reminder')).length, 0);
    });

    it('respeita "E-mails de avisos" desligado: avisa no app, sem e-mail', async () => {
      const p = await registerPersonal('Personal Sem Mail');
      const student = await registerStudent('Sem Mail');
      await link(student, p);
      await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }] });
      await backdateLink(student, 12);
      await pool.execute('UPDATE users SET email_notifications = 0 WHERE email = ?', [student.email]);

      const before = MailService.getOutbox().filter((m) => m.to === student.email).length;
      await InactivityService.run({ days: 7 });
      assert.equal((await notes(student, 'inactivity_reminder')).length, 1);
      assert.equal(MailService.getOutbox().filter((m) => m.to === student.email).length, before);
    });

    it('aluno sem treino atribuído não é cobrado, mesmo com treino ativo de outro aluno', async () => {
      const p = await registerPersonal('Personal Dois Alunos');
      const withWorkout = await registerStudent('Com Treino');
      const without = await registerStudent('Sem Treino Atribuido');
      await link(withWorkout, p, { assign: false });
      await link(without, p, { assign: false });
      const { workout } = await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }], assign: false });
      await assign(p, workout, [withWorkout]);
      await backdateLink(withWorkout, 20);
      await backdateLink(without, 20);

      await InactivityService.run({ days: 7 });
      const alerts = await notes(p, 'student_inactive');
      assert.equal(alerts.length, 1, 'só quem tem treino para fazer');
      assert.match(alerts[0].title, /Com Treino/);
      assert.equal((await notes(without, 'inactivity_reminder')).length, 0, 'sem treino atribuído, sem e-mail de "volte a treinar"');
    });

    it('aluno antigo que acabou de receber treino não nasce parado; passa a contar da atribuição', async () => {
      const p = await registerPersonal('Personal Atribui Hoje');
      const student = await registerStudent('Veterano Sem Treino');
      await link(student, p, { assign: false });
      await pool.execute('UPDATE personal_student SET linked_at = DATE_SUB(NOW(), INTERVAL 30 DAY) WHERE student_id = ?', [student.student.id]);
      const { workout } = await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }], assign: false });
      await assign(p, workout, [student]);

      await InactivityService.run({ days: 7 });
      assert.equal((await notes(p, 'student_inactive')).length, 0, 'vinculado há 30 dias, mas o treino chegou agora');

      await pool.execute('UPDATE workout_students SET assigned_at = DATE_SUB(NOW(), INTERVAL 9 DAY) WHERE student_id = ?', [student.student.id]);
      await InactivityService.run({ days: 7 });
      const alerts = await notes(p, 'student_inactive');
      assert.equal(alerts.length, 1);
      assert.match(alerts[0].body, /9 dias/, 'conta desde que o treino foi atribuído');
    });

    it('treino atribuído mas inativo ou arquivado não gera cobrança', async () => {
      const p = await registerPersonal('Personal Arquivou');
      const student = await registerStudent('Treino Arquivado');
      await link(student, p);
      const { workout } = await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }] });
      await backdateLink(student, 20);
      await api('PATCH', `/api/workouts/${workout.id}/status`, { token: p.token, body: { status: 'archived' } });

      await InactivityService.run({ days: 7 });
      assert.equal((await notes(p, 'student_inactive')).length, 0);
    });

    it('aluno desvinculado deixa de ser avisado', async () => {
      const p = await registerPersonal('Personal Removeu');
      const student = await registerStudent('Saiu');
      await link(student, p);
      await createWorkout(p, { exercises: [{ name: 'X', min_series: 1, min_reps: 5 }] });
      await backdateLink(student, 12);
      await api('DELETE', `/api/personals/remove-student/${student.student.id}`, { token: p.token });

      await InactivityService.run({ days: 7 });
      assert.equal((await notes(p, 'student_inactive')).length, 0);
    });
  });
});
