const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout, assign } = require('../helpers');
const MailService = require('../../src/services/mailService');

const list = async (user) => (await api('GET', '/api/notifications', { token: user.token })).data;
const patchStatus = (personal, workout, status) =>
  api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status } });
const mailsTo = (email) => MailService.getOutbox().filter((m) => m.to === email);

describe('notificações no app e e-mails de aviso', () => {
  before(startServer);
  after(stopServer);
  beforeEach(() => MailService.clearOutbox());

  it('exige autenticação', async () => {
    assert.equal((await api('GET', '/api/notifications')).status, 401);
    assert.equal((await api('POST', '/api/notifications/read-all')).status, 401);
    assert.equal((await api('POST', '/api/notifications/1/read')).status, 401);
  });

  it('usuário novo não tem notificações', async () => {
    const student = await registerStudent();
    const data = await list(student);
    assert.deepEqual(data.items, []);
    assert.equal(data.unread_count, 0);
  });

  describe('vínculo e conclusão de treino (avisos ao personal)', () => {
    it('o personal é avisado quando um aluno se vincula', async () => {
      const personal = await registerPersonal('Carlos Lima');
      const student = await registerStudent('Maria Souza');
      await link(student, personal);

      const data = await list(personal);
      assert.equal(data.unread_count, 1);
      assert.equal(data.items[0].type, 'student_linked');
      assert.equal(data.items[0].title, 'Novo aluno vinculado');
      assert.match(data.items[0].body, /Maria Souza/);
      assert.equal(data.items[0].read, false);
      assert.equal((await list(student)).items.length, 0, 'o aluno não recebe o aviso do próprio vínculo');
    });

    it('o personal é avisado quando o aluno conclui um treino', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent('Maria Souza');
      await link(student, personal);
      const { workout, exercises } = await createWorkout(personal, { name: 'Treino A', exercises: [{ name: 'Supino' }, { name: 'Remada' }] });

      const exec = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token })).data.execution;
      await api('POST', `/api/executions/${exec.id}/record`, { token: student.token, body: { exercise_id: exercises[0].id, series_done: 3, reps_done: 10, load: 20 } });
      await api('POST', `/api/executions/${exec.id}/finish`, { token: student.token });

      const done = (await list(personal)).items.find((n) => n.type === 'workout_completed');
      assert.ok(done);
      assert.equal(done.title, 'Maria Souza concluiu um treino');
      assert.match(done.body, /Treino A/);
      assert.match(done.body, /1\/2 exercícios/);
    });

    it('treino de um dia do calendário informa o dia', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal);
      const { workout } = await createWorkout(personal, { name: 'Semana' });
      const ex = (await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { name: 'Puxada', min_series: 3, min_reps: 10, day_index: 2 } })).data;
      const exec = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token, body: { day: 2 } })).data.execution;
      await api('POST', `/api/executions/${exec.id}/record`, { token: student.token, body: { exercise_id: ex.id, series_done: 3, reps_done: 10, load: 30 } });
      await api('POST', `/api/executions/${exec.id}/finish`, { token: student.token });

      const done = (await list(personal)).items.find((n) => n.type === 'workout_completed');
      assert.match(done.body, /Terça-feira/);
    });
  });

  describe('treino novo ou reativado (avisos aos alunos)', () => {
    it('criar um treino não avisa ninguém; atribuir avisa só os alunos atribuídos, no app e por e-mail', async () => {
      const personal = await registerPersonal('Carlos Lima');
      const assigned = await registerStudent('Maria Souza');
      const otherLinked = await registerStudent('João Lima');
      const stranger = await registerStudent('Estranho');
      await link(assigned, personal, { assign: false });
      await link(otherLinked, personal, { assign: false });
      MailService.clearOutbox();

      const { workout } = await createWorkout(personal, { name: 'Treino de Peito', active: false, assign: false });
      assert.equal((await list(assigned)).items.length, 0, 'o treino nasce sem alunos: ninguém é avisado');

      await assign(personal, workout, [assigned]);

      const n = (await list(assigned)).items[0];
      assert.equal(n.type, 'workout_created');
      assert.equal(n.title, 'Novo treino de Carlos Lima');
      assert.match(n.body, /Treino de Peito/);
      assert.equal(n.link, `/meus-treinos/${workout.id}`);
      assert.equal((await list(otherLinked)).items.length, 0, 'aluno vinculado mas não atribuído não recebe');
      assert.equal((await list(stranger)).items.length, 0, 'aluno não vinculado não recebe');
      assert.equal((await list(personal)).items.filter((x) => x.type === 'workout_created').length, 0, 'o personal não avisa a si mesmo');

      const mail = mailsTo(assigned.email)[0];
      assert.match(mail.subject, /Novo treino de Carlos Lima: Treino de Peito/);
      assert.ok(mail.text.includes(`/meus-treinos/${workout.id}`));
      assert.equal(mailsTo(otherLinked.email).length, 0);
      assert.equal(mailsTo(stranger.email).length, 0);
    });

    it('reativar um treino avisa; manter ativo ou desativar não', async () => {
      const personal = await registerPersonal('Carlos Lima');
      const student = await registerStudent();
      await link(student, personal);
      const { workout } = await createWorkout(personal, { name: 'Treino B' });
      const before = (await list(student)).items.length;

      await patchStatus(personal, workout, 'active');
      await patchStatus(personal, workout, 'inactive');
      await patchStatus(personal, workout, 'archived');
      assert.equal((await list(student)).items.length, before, 'ativo→ativo, ativo→inativo e inativo→arquivado não avisam');

      MailService.clearOutbox();
      await patchStatus(personal, workout, 'active');
      const after = await list(student);
      assert.equal(after.items.length, before + 1);
      assert.equal(after.items[0].type, 'workout_reactivated');
      assert.match(mailsTo(student.email)[0].subject, /^Treino reativado/);
    });

    it('editar o treino não gera aviso', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal);
      const { workout } = await createWorkout(personal);
      const before = (await list(student)).items.length;
      await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { name: 'Novo nome' } });
      await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { name: 'X', min_series: 3, min_reps: 10 } });
      assert.equal((await list(student)).items.length, before);
    });
  });

  describe('preferência de e-mail', () => {
    it('o perfil informa a preferência (padrão: ligada) e permite desligar', async () => {
      const student = await registerStudent();
      const profile = await api('GET', '/api/users/profile', { token: student.token });
      assert.equal(profile.data.email_notifications, true);

      const off = await api('PUT', '/api/users/profile', { token: student.token, body: { email_notifications: false } });
      assert.equal(off.data.email_notifications, false);
      assert.equal((await api('PUT', '/api/users/profile', { token: student.token, body: { email_notifications: 'talvez' } })).status, 400);
    });

    it('com e-mails desligados o aluno continua recebendo o aviso no app, mas não o e-mail', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal);
      await api('PUT', '/api/users/profile', { token: student.token, body: { email_notifications: false } });
      MailService.clearOutbox();

      await createWorkout(personal, { name: 'Sem e-mail' });
      assert.equal(mailsTo(student.email).length, 0);
      assert.equal((await list(student)).items[0].type, 'workout_created');
    });

    it('e-mails da conta (senha) são enviados mesmo com os avisos desligados', async () => {
      const student = await registerStudent();
      await api('PUT', '/api/users/profile', { token: student.token, body: { email_notifications: false } });
      MailService.clearOutbox();
      await api('POST', '/api/auth/forgot-password', { body: { email: student.email } });
      assert.equal(mailsTo(student.email).length, 1);
    });
  });

  describe('ler e marcar como lida', () => {
    it('mais recentes primeiro; marcar uma e todas como lidas atualiza o contador', async () => {
      const personal = await registerPersonal();
      for (let i = 0; i < 3; i++) await link(await registerStudent(`Aluno ${i}`), personal);

      let data = await list(personal);
      assert.equal(data.unread_count, 3);
      assert.deepEqual(data.items.map((n) => n.body.match(/Aluno \d/)[0]), ['Aluno 2', 'Aluno 1', 'Aluno 0']);

      assert.equal((await api('POST', `/api/notifications/${data.items[0].id}/read`, { token: personal.token })).status, 200);
      data = await list(personal);
      assert.equal(data.unread_count, 2);
      assert.equal(data.items[0].read, true);

      assert.equal((await api('POST', `/api/notifications/${data.items[0].id}/read`, { token: personal.token })).status, 200, 'marcar de novo é inofensivo');

      const all = await api('POST', '/api/notifications/read-all', { token: personal.token });
      assert.equal(all.data.updated, 2);
      data = await list(personal);
      assert.equal(data.unread_count, 0);
      assert.ok(data.items.every((n) => n.read));
    });

    it('um usuário não lê nem altera as notificações de outro', async () => {
      const personal = await registerPersonal();
      const other = await registerPersonal();
      await link(await registerStudent(), personal);
      const mine = (await list(personal)).items[0];

      assert.equal((await list(other)).items.length, 0);
      assert.equal((await api('POST', `/api/notifications/${mine.id}/read`, { token: other.token })).status, 404);
      assert.equal((await list(personal)).unread_count, 1, 'a notificação continua não lida');
      assert.equal((await api('POST', '/api/notifications/read-all', { token: other.token })).data.updated, 0);
      assert.equal((await list(personal)).unread_count, 1);
    });

    it('unread-count devolve só o total e acompanha as leituras', async () => {
      const personal = await registerPersonal();
      assert.equal((await api('GET', '/api/notifications/unread-count', { token: personal.token })).data.unread_count, 0);
      await link(await registerStudent(), personal);
      await link(await registerStudent(), personal);
      const count = () => api('GET', '/api/notifications/unread-count', { token: personal.token });
      assert.equal((await count()).data.unread_count, 2);
      await api('POST', '/api/notifications/read-all', { token: personal.token });
      assert.equal((await count()).data.unread_count, 0);
      assert.equal((await api('GET', '/api/notifications/unread-count')).status, 401);
    });

    it('id inválido → 400; inexistente → 404', async () => {
      const user = await registerStudent();
      assert.equal((await api('POST', '/api/notifications/abc/read', { token: user.token })).status, 400);
      assert.equal((await api('POST', '/api/notifications/99999999/read', { token: user.token })).status, 404);
    });
  });
});
