const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout } = require('../helpers');
const pool = require('../../src/config/database');

/**
 * Executa um treino pela API e depois ajusta a data (dias atrás) e a duração direto no banco,
 * para os relatórios terem números conhecidos.
 * @param {number[][]} sets - [[carga, reps], ...] no exercício `exercise`
 */
async function runWorkout({ student, workout, exercise, daysAgo, seconds = 3000, sets = [[20, 10], [20, 10], [20, 8]] }) {
  const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
  const execution = started.data.execution;

  for (let i = 0; i < sets.length; i++) {
    await api('POST', `/api/executions/${execution.id}/record`, {
      token: student.token,
      body: { exercise_id: exercise.id, series_done: i + 1, reps_done: sets[i][1], load: sets[i][0] },
    });
  }

  await api('POST', `/api/executions/${execution.id}/finish`, { token: student.token });
  await pool.execute('UPDATE workout_executions SET executed_at = DATE_SUB(NOW(), INTERVAL ? DAY), duration = ? WHERE id = ?', [daysAgo, seconds, execution.id]);

  return execution.id;
}

const summary = (user, days = 30) => api('GET', `/api/reports/student/summary?days=${days}`, { token: user.token });

describe('relatórios', () => {
  let personal;
  let other;

  before(async () => {
    await startServer();
    personal = await registerPersonal('Carlos Lima');
    other = await registerPersonal('Outro Personal');
  });
  after(stopServer);

  const setup = async (name = 'Aluno') => {
    const student = await registerStudent(name);
    await link(student, personal);
    return student;
  };

  describe('acesso', () => {
    it('exige autenticação e respeita o papel', async () => {
      const student = await setup();
      assert.equal((await api('GET', '/api/reports/student/summary')).status, 401);
      assert.equal((await api('GET', '/api/reports/student/summary', { token: personal.token })).status, 401);
      assert.equal((await api('GET', '/api/reports/personal/overview', { token: student.token })).status, 401);
      assert.equal((await api('GET', '/api/reports/personal/overview')).status, 401);
    });

    it('período aceita 7, 30 e 90; outro valor → 400', async () => {
      const student = await setup();
      for (const days of [7, 30, 90]) assert.equal((await summary(student, days)).status, 200, `${days}`);
      for (const days of [0, 1, 15, 365, 'abc']) assert.equal((await summary(student, days)).status, 400, `${days}`);
      assert.equal((await api('GET', '/api/reports/student/summary', { token: student.token })).data.period_days, 30, 'padrão 30 dias');
    });
  });

  describe('evolução do aluno', () => {
    it('aluno sem treinos: zeros, sem sequência e "parado"', async () => {
      const student = await setup();
      const res = await summary(student);
      assert.equal(res.data.workouts, 0);
      assert.equal(res.data.volume, 0);
      assert.equal(res.data.streak_weeks, 0);
      assert.equal(res.data.last_workout_at, null);
      assert.equal(res.data.days_since_last, null);
      assert.equal(res.data.status, 'stalled');
      assert.equal(res.data.weeks.length, 12);
      assert.ok(res.data.weeks.every((w) => w.workouts === 0));
    });

    it('totais do período: treinos, tempo, volume e dias ativos', async () => {
      const student = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino reto' }] });
      const ctx = { student, workout, exercise: exercises[0] };
      // 3 séries por treino: 20×10 + 20×10 + 20×8 = 560 kg de volume
      await runWorkout({ ...ctx, daysAgo: 0, seconds: 3000 });
      await runWorkout({ ...ctx, daysAgo: 2, seconds: 2400 });
      await runWorkout({ ...ctx, daysAgo: 9, seconds: 3600 });
      await runWorkout({ ...ctx, daysAgo: 20, seconds: 1800 });
      await runWorkout({ ...ctx, daysAgo: 100, seconds: 9999 });

      const d7 = (await summary(student, 7)).data;
      assert.equal(d7.workouts, 2);
      assert.equal(d7.seconds, 5400);
      assert.equal(d7.avg_seconds, 2700);
      assert.equal(d7.volume, 1120);
      assert.equal(d7.active_days, 2);

      const d30 = (await summary(student, 30)).data;
      assert.equal(d30.workouts, 4);
      assert.equal(d30.seconds, 3000 + 2400 + 3600 + 1800);
      assert.equal(d30.volume, 2240);

      const d90 = (await summary(student, 90)).data;
      assert.equal(d90.workouts, 4, 'o treino de 100 dias atrás fica de fora');
    });

    it('último treino e situação (em dia / atenção / parado)', async () => {
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }] });
      const cases = [[3, 'on_track'], [10, 'attention'], [30, 'stalled']];

      for (const [daysAgo, status] of cases) {
        const student = await setup();
        await runWorkout({ student, workout, exercise: exercises[0], daysAgo });
        const data = (await summary(student, 90)).data;
        assert.equal(data.days_since_last, daysAgo);
        assert.equal(data.status, status, `${daysAgo} dias`);
        assert.ok(data.last_workout_at);
      }
    });

    it('série semanal: 12 semanas, zeros nas vazias e a semana atual por último', async () => {
      const student = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }] });
      const ctx = { student, workout, exercise: exercises[0] };
      // 7 dias de intervalo = sempre semanas consecutivas, uma execução por semana
      await runWorkout({ ...ctx, daysAgo: 0 });
      await runWorkout({ ...ctx, daysAgo: 7 });
      await runWorkout({ ...ctx, daysAgo: 14 });

      const { weeks } = (await summary(student, 90)).data;
      assert.equal(weeks.length, 12);
      const [[{ week_start: dbWeek }]] = await pool.execute("SELECT DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), '%Y-%m-%d') AS week_start");
      assert.equal(weeks[11].week_start, dbWeek, 'a última é a semana atual (pelo relógio do banco)');
      assert.deepEqual(weeks.slice(9).map((w) => w.workouts), [1, 1, 1]);
      assert.ok(weeks.slice(0, 9).every((w) => w.workouts === 0));
      assert.equal(weeks[11].volume, 560);
      assert.equal(weeks[11].seconds, 3000);
    });

    it('sequência de semanas: seguidas contam; uma semana em branco quebra', async () => {
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }] });
      const ctx = (student) => ({ student, workout, exercise: exercises[0] });

      const three = await setup();
      for (const d of [0, 7, 14]) await runWorkout({ ...ctx(three), daysAgo: d });
      assert.equal((await summary(three)).data.streak_weeks, 3);

      const broken = await setup();
      for (const d of [0, 7, 14, 28]) await runWorkout({ ...ctx(broken), daysAgo: d });
      assert.equal((await summary(broken)).data.streak_weeks, 3, 'a semana de 21 dias atrás ficou em branco');

      const gap = await setup();
      for (const d of [0, 14]) await runWorkout({ ...ctx(gap), daysAgo: d });
      assert.equal((await summary(gap)).data.streak_weeks, 1);
    });

    it('records do período contam os records batidos na janela', async () => {
      const student = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }, { name: 'Remada' }] });
      await runWorkout({ student, workout, exercise: exercises[0], daysAgo: 1 });
      await runWorkout({ student, workout, exercise: exercises[1], daysAgo: 1 });
      assert.equal((await summary(student, 7)).data.records, 2);

      const [[owner]] = await pool.execute('SELECT id FROM students WHERE id = ?', [student.student.id]);
      await pool.execute('UPDATE exercise_best_records SET record_date = DATE_SUB(NOW(), INTERVAL 60 DAY) WHERE student_id = ? AND exercise_id = ?', [owner.id, exercises[1].id]);
      assert.equal((await summary(student, 7)).data.records, 1);
      assert.equal((await summary(student, 90)).data.records, 2);
    });

    it('treinos não finalizados não entram nos relatórios', async () => {
      const student = await setup();
      const { workout } = await createWorkout(personal, { exercises: [{ name: 'Supino' }] });
      await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
      assert.equal((await summary(student)).data.workouts, 0);
    });
  });

  describe('progressão por exercício', () => {
    it('lista os exercícios com histórico e traz a carga máxima por treino', async () => {
      const student = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino reto' }, { name: 'Sem histórico' }] });
      const ex = exercises[0];
      const ctx = { student, workout, exercise: ex };
      await runWorkout({ ...ctx, daysAgo: 21, sets: [[15, 12], [15, 10]] });
      await runWorkout({ ...ctx, daysAgo: 14, sets: [[17.5, 10], [20, 8], [20, 9]] });
      await runWorkout({ ...ctx, daysAgo: 7, sets: [[20, 10], [22.5, 6]] });
      await runWorkout({ ...ctx, daysAgo: 0, sets: [[22.5, 8]] });

      const list = await api('GET', '/api/reports/student/exercises', { token: student.token });
      assert.deepEqual(list.data.map((e) => e.name), ['Supino reto'], 'só exercícios com histórico');
      assert.equal(list.data[0].sessions, 4);
      assert.equal(list.data[0].best_load, 22.5);

      const res = await api('GET', `/api/reports/student/exercises/${ex.id}`, { token: student.token });
      assert.equal(res.status, 200);
      assert.equal(res.data.exercise.name, 'Supino reto');
      assert.deepEqual(res.data.sessions.map((s) => s.max_load), [15, 20, 22.5, 22.5], 'do mais antigo ao mais recente');
      assert.deepEqual(res.data.sessions.map((s) => s.reps_at_max), [12, 9, 6, 8], 'repetições na carga máxima (maior em caso de empate)');
      assert.deepEqual(res.data.sessions.map((s) => s.sets), [2, 3, 2, 1]);
      assert.equal(res.data.sessions[1].volume, 17.5 * 10 + 20 * 8 + 20 * 9);
      assert.equal(res.data.first_load, 15);
      assert.equal(res.data.last_load, 22.5);
      assert.equal(res.data.best_load, 22.5);
      assert.equal(res.data.change, 7.5);
    });

    it('exercício sem histórico, inexistente ou de outro aluno → 404; id inválido → 400', async () => {
      const student = await setup();
      const stranger = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }, { name: 'Vazio' }] });
      await runWorkout({ student, workout, exercise: exercises[0], daysAgo: 1 });

      const get = (user, id) => api('GET', `/api/reports/student/exercises/${id}`, { token: user.token });
      assert.equal((await get(student, exercises[1].id)).status, 404);
      assert.equal((await get(student, 99999999)).status, 404);
      assert.equal((await get(stranger, exercises[0].id)).status, 404, 'o histórico é só de quem treinou');
      assert.equal((await get(student, 'abc')).status, 400);
    });

    it('mostra no máximo as 30 sessões mais recentes', async () => {
      const student = await setup();
      const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino' }] });
      for (let i = 0; i < 32; i++) {
        await runWorkout({ student, workout, exercise: exercises[0], daysAgo: 40 - i, sets: [[10 + i, 10]] });
      }
      const res = await api('GET', `/api/reports/student/exercises/${exercises[0].id}`, { token: student.token });
      assert.equal(res.data.sessions.length, 30);
      assert.equal(res.data.sessions[29].max_load, 41, 'a mais recente está no fim');
      assert.equal(res.data.sessions[0].max_load, 12, 'as 2 mais antigas ficaram de fora');
    });
  });

  describe('visão do personal', () => {
    it('totais, ativos e uma linha por aluno, com os mais atrasados primeiro', async () => {
      const boss = await registerPersonal();
      const { workout, exercises } = await createWorkout(boss, { exercises: [{ name: 'Supino' }] });
      const mk = async (name, daysAgoList) => {
        const student = await registerStudent(name);
        await link(student, boss);
        for (const d of daysAgoList) await runWorkout({ student, workout, exercise: exercises[0], daysAgo: d, seconds: 3000 });
        return student;
      };
      const maria = await mk('Maria Em Dia', [0, 7]);
      const ana = await mk('Ana Atenção', [11]);
      const lucas = await mk('Lucas Parado', [40]);
      const nunca = await mk('Zé Nunca Treinou', []);

      const res = await api('GET', '/api/reports/personal/overview?days=30', { token: boss.token });
      assert.equal(res.status, 200);
      const d = res.data;
      assert.equal(d.students_total, 4);
      assert.equal(d.students_active, 2, 'Maria e Ana treinaram nos últimos 30 dias');
      assert.equal(d.workouts, 3);
      assert.equal(d.seconds, 9000);
      assert.equal(d.avg_seconds, 3000);
      assert.equal(d.volume, 560 * 3);
      assert.equal(d.weeks.length, 12);

      assert.deepEqual(d.students.map((s) => s.name), ['Zé Nunca Treinou', 'Lucas Parado', 'Ana Atenção', 'Maria Em Dia'], 'mais atrasados primeiro (quem nunca treinou no topo)');
      const by = Object.fromEntries(d.students.map((s) => [s.name, s]));
      assert.equal(by['Maria Em Dia'].status, 'on_track');
      assert.equal(by['Maria Em Dia'].workouts, 2);
      assert.equal(by['Maria Em Dia'].streak_weeks, 2);
      assert.equal(by['Ana Atenção'].status, 'attention');
      assert.equal(by['Ana Atenção'].days_since_last, 11);
      assert.equal(by['Lucas Parado'].status, 'stalled');
      assert.equal(by['Lucas Parado'].workouts, 0, 'o treino de 40 dias atrás fica fora dos 30 dias');
      assert.equal(by['Lucas Parado'].days_since_last, 40, 'mas conta para o último treino');
      assert.equal(by['Zé Nunca Treinou'].last_workout_at, null);
      assert.equal(by['Zé Nunca Treinou'].status, 'stalled');
      void maria; void ana; void lucas; void nunca;
    });

    it('personal sem alunos: tudo zerado', async () => {
      const lonely = await registerPersonal();
      const res = await api('GET', '/api/reports/personal/overview', { token: lonely.token });
      assert.equal(res.data.students_total, 0);
      assert.equal(res.data.workouts, 0);
      assert.deepEqual(res.data.students, []);
      assert.equal(res.data.weeks.length, 12);
    });

    it('só conta treinos do próprio personal e de alunos ainda vinculados', async () => {
      const boss = await registerPersonal();
      const rival = await registerPersonal();
      const mine = await createWorkout(boss, { exercises: [{ name: 'Supino' }] });
      const theirs = await createWorkout(rival, { exercises: [{ name: 'Remada' }] });

      const student = await registerStudent('Aluno Dos Dois');
      await link(student, boss);
      await link(student, rival);
      await runWorkout({ student, workout: mine.workout, exercise: mine.exercises[0], daysAgo: 1 });
      await runWorkout({ student, workout: theirs.workout, exercise: theirs.exercises[0], daysAgo: 1 });
      await runWorkout({ student, workout: theirs.workout, exercise: theirs.exercises[0], daysAgo: 2 });

      const bossView = (await api('GET', '/api/reports/personal/overview', { token: boss.token })).data;
      assert.equal(bossView.workouts, 1, 'o treino do outro personal não aparece');
      const rivalView = (await api('GET', '/api/reports/personal/overview', { token: rival.token })).data;
      assert.equal(rivalView.workouts, 2);
      assert.equal((await summary(student, 30)).data.workouts, 3, 'o aluno vê tudo o que fez');

      await api('POST', `/api/personals/unlink-student/${boss.personal.id}`, { token: student.token });
      const after = (await api('GET', '/api/reports/personal/overview', { token: boss.token })).data;
      assert.equal(after.students_total, 0);
      assert.equal(after.workouts, 0, 'aluno desvinculado sai dos relatórios');
    });

    it('detalhe de um aluno vinculado: mesma evolução, filtrada pelo personal', async () => {
      const boss = await registerPersonal();
      const rival = await registerPersonal();
      const mine = await createWorkout(boss, { exercises: [{ name: 'Supino' }] });
      const theirs = await createWorkout(rival, { exercises: [{ name: 'Remada' }] });
      const student = await registerStudent('Maria Souza');
      await link(student, boss);
      await link(student, rival);
      await runWorkout({ student, workout: mine.workout, exercise: mine.exercises[0], daysAgo: 1, sets: [[30, 10]] });
      await runWorkout({ student, workout: theirs.workout, exercise: theirs.exercises[0], daysAgo: 1, sets: [[99, 10]] });

      const base = `/api/reports/personal/students/${student.student.id}`;
      const res = await api('GET', `${base}/summary?days=30`, { token: boss.token });
      assert.equal(res.status, 200);
      assert.equal(res.data.student.name, 'Maria Souza');
      assert.equal(res.data.workouts, 1);
      assert.equal(res.data.volume, 300, 'sem o volume do treino do outro personal');

      const exercises = (await api('GET', `${base}/exercises`, { token: boss.token })).data;
      assert.deepEqual(exercises.map((e) => e.name), ['Supino']);
      assert.equal((await api('GET', `${base}/exercises/${mine.exercises[0].id}`, { token: boss.token })).status, 200);
      assert.equal((await api('GET', `${base}/exercises/${theirs.exercises[0].id}`, { token: boss.token })).status, 404, 'exercício de outro personal');
    });

    it('aluno não vinculado, inexistente ou id inválido → 404/400', async () => {
      const boss = await registerPersonal();
      const stranger = await registerStudent();
      const base = (id) => `/api/reports/personal/students/${id}`;
      assert.equal((await api('GET', `${base(stranger.student.id)}/summary`, { token: boss.token })).status, 404);
      assert.equal((await api('GET', `${base(stranger.student.id)}/exercises`, { token: boss.token })).status, 404);
      assert.equal((await api('GET', `${base(99999999)}/summary`, { token: boss.token })).status, 404);
      assert.equal((await api('GET', `${base('abc')}/summary`, { token: boss.token })).status, 400);
    });
  });
});
