const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, assign } = require('../helpers');

describe('calendário do treino (exercícios por dia)', () => {
  let personal;
  let student;

  // O treino já nasce atribuído ao aluno do teste (aluno só vê treinos atribuídos a ele)
  const createWorkout = async (body = { name: 'Semanal', period: 'week' }) => {
    const workout = (await api('POST', '/api/workouts', { token: personal.token, body })).data;
    await assign(personal, workout, [student]);
    return workout;
  };
  const addItem = (workout, body, token = personal.token) =>
    api('POST', `/api/workouts/${workout.id}/exercises`, { token, body: { min_series: 3, min_reps: 10, ...body } });
  const activate = (workout) =>
    api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'active' } });
  const list = async (workout) => (await api('GET', `/api/workouts/${workout.id}/exercises`, { token: personal.token })).data;

  before(async () => {
    await startServer();
    personal = await registerPersonal();
    student = await registerStudent();
    await link(student, personal);
  });
  after(stopServer);

  describe('treino semanal', () => {
    it('não tem mês de referência e aceita dias de 1 (segunda) a 7 (domingo)', async () => {
      const workout = await createWorkout();
      assert.equal(workout.reference_month, null);

      for (const day of [1, 4, 7]) {
        const res = await addItem(workout, { name: `Dia ${day}`, day_index: day });
        assert.equal(res.status, 201);
        assert.equal(res.data.day_index, day);
      }
    });

    it('recusa dia fora de 1-7 e aceita null (sem dia)', async () => {
      const workout = await createWorkout();
      assert.equal((await addItem(workout, { name: 'x', day_index: 8 })).status, 400);
      assert.equal((await addItem(workout, { name: 'x', day_index: 0 })).status, 400);
      assert.equal((await addItem(workout, { name: 'x', day_index: 32 })).status, 400);
      assert.equal((await addItem(workout, { name: 'x', day_index: 'segunda' })).status, 400);
      const none = await addItem(workout, { name: 'sem dia', day_index: null });
      assert.equal(none.status, 201);
      assert.equal(none.data.day_index, null);
    });

    it('item sem day_index nasce sem dia (compatível com treinos antigos)', async () => {
      const workout = await createWorkout();
      assert.equal((await addItem(workout, { name: 'antigo' })).data.day_index, null);
    });

    it('cardio também recebe dia', async () => {
      const workout = await createWorkout();
      const res = await addItem(workout, { type: 'cardio', name: 'Esteira', duration_min: 20, day_index: 3, min_series: undefined, min_reps: undefined });
      assert.equal(res.status, 201);
      assert.equal(res.data.day_index, 3);
    });

    it('editar o dia de um item e tirá-lo do calendário', async () => {
      const workout = await createWorkout();
      const item = (await addItem(workout, { name: 'Supino', day_index: 1 })).data;
      const moved = await api('PUT', `/api/exercises/${item.id}`, { token: personal.token, body: { day_index: 5 } });
      assert.equal(moved.data.day_index, 5);
      assert.equal((await api('PUT', `/api/exercises/${item.id}`, { token: personal.token, body: { day_index: 9 } })).status, 400);
      const cleared = await api('PUT', `/api/exercises/${item.id}`, { token: personal.token, body: { day_index: null } });
      assert.equal(cleared.data.day_index, null);
    });

    it('não aceita mês de referência', async () => {
      const workout = await createWorkout();
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { reference_month: '2026-12' } });
      assert.equal(res.status, 400);
    });
  });

  describe('treino mensal', () => {
    it('usa o mês atual por padrão e aceita um mês de referência', async () => {
      const now = new Date();
      const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const auto = await createWorkout({ name: 'Mensal', period: 'month' });
      assert.equal(auto.reference_month, current);

      const feb = await createWorkout({ name: 'Fevereiro', period: 'month', reference_month: '2026-02' });
      assert.equal(feb.reference_month, '2026-02');
    });

    it('formato de mês inválido → 400', async () => {
      for (const reference_month of ['2026-13', '2026-00', '26-02', '2026/02', 'fevereiro', '2026-2']) {
        const res = await api('POST', '/api/workouts', { token: personal.token, body: { name: 'x', period: 'month', reference_month } });
        assert.equal(res.status, 400, reference_month);
      }
    });

    it('o dia máximo depende do mês (fevereiro de 2026 tem 28 dias)', async () => {
      const feb = await createWorkout({ name: 'Fev', period: 'month', reference_month: '2026-02' });
      assert.equal((await addItem(feb, { name: 'a', day_index: 28 })).status, 201);
      assert.equal((await addItem(feb, { name: 'b', day_index: 29 })).status, 400);

      const dec = await createWorkout({ name: 'Dez', period: 'month', reference_month: '2026-12' });
      assert.equal((await addItem(dec, { name: 'c', day_index: 31 })).status, 201);
    });

    it('trocar para um mês mais curto tira do calendário só os dias que deixaram de existir', async () => {
      const workout = await createWorkout({ name: 'Troca', period: 'month', reference_month: '2026-01' });
      await addItem(workout, { name: 'dia 5', day_index: 5 });
      await addItem(workout, { name: 'dia 31', day_index: 31 });

      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { reference_month: '2026-02' } });
      assert.equal(res.status, 200);
      assert.equal(res.data.reference_month, '2026-02');
      assert.equal(res.data.days_reset, true);

      const byName = Object.fromEntries((await list(workout)).map((e) => [e.name, e.day_index]));
      assert.equal(byName['dia 5'], 5);
      assert.equal(byName['dia 31'], null);
    });

    it('trocar de mês sem perder dias não marca days_reset', async () => {
      const workout = await createWorkout({ name: 'Sem perda', period: 'month', reference_month: '2026-01' });
      await addItem(workout, { name: 'dia 10', day_index: 10 });
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { reference_month: '2026-03' } });
      assert.equal(res.data.days_reset, false);
      assert.equal((await list(workout))[0].day_index, 10);
    });
  });

  describe('mudança de período', () => {
    it('semana → mês: tira os itens do calendário e define o mês atual', async () => {
      const workout = await createWorkout();
      await addItem(workout, { name: 'a', day_index: 2 });
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { period: 'month' } });
      assert.equal(res.data.period, 'month');
      assert.match(res.data.reference_month, /^\d{4}-\d{2}$/);
      assert.equal(res.data.days_reset, true);
      assert.equal((await list(workout))[0].day_index, null);
    });

    it('mês → semana: mês de referência volta a ser nulo e os dias são reiniciados', async () => {
      const workout = await createWorkout({ name: 'M', period: 'month', reference_month: '2026-12' });
      await addItem(workout, { name: 'a', day_index: 20 });
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { period: 'week' } });
      assert.equal(res.data.reference_month, null);
      assert.equal(res.data.days_reset, true);
      assert.equal((await list(workout))[0].day_index, null);
    });

    it('editar só o nome não mexe no calendário', async () => {
      const workout = await createWorkout();
      await addItem(workout, { name: 'a', day_index: 2 });
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { name: 'Novo nome' } });
      assert.equal(res.data.days_reset, false);
      assert.equal((await list(workout))[0].day_index, 2);
    });

    it('manter o mesmo período não reinicia nada', async () => {
      const workout = await createWorkout();
      await addItem(workout, { name: 'a', day_index: 2 });
      const res = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { period: 'week' } });
      assert.equal(res.data.days_reset, false);
    });
  });

  describe('reordenar dentro do dia', () => {
    it('só troca com itens do mesmo dia; a ordem de um dia não afeta os outros', async () => {
      const workout = await createWorkout();
      const a = (await addItem(workout, { name: 'A', day_index: 1 })).data;
      const c = (await addItem(workout, { name: 'C', day_index: 2 })).data;
      const b = (await addItem(workout, { name: 'B', day_index: 1 })).data;
      const move = (id, direction) => api('PATCH', `/api/exercises/${id}/move`, { token: personal.token, body: { direction } });

      // Ordem global: A(1) C(2) B(3). Dia 1 = [A, B]. Descer A deve trocar com B (e não com C).
      const res = await move(a.id, 'down');
      assert.equal(res.status, 200);
      const day1 = res.data.filter((e) => e.day_index === 1).map((e) => e.name);
      assert.deepEqual(day1, ['B', 'A']);
      assert.equal(res.data.find((e) => e.id === c.id).order, 2, 'o item do outro dia não mudou de posição');

      // C é o único do dia 2: não sobe nem desce
      assert.equal((await move(c.id, 'up')).status, 409);
      assert.equal((await move(c.id, 'down')).status, 409);
      assert.equal((await move(b.id, 'up')).status, 409, 'B já é o primeiro do dia 1');
    });

    it('itens sem dia também formam o próprio grupo', async () => {
      const workout = await createWorkout();
      const a = (await addItem(workout, { name: 'A' })).data;
      await addItem(workout, { name: 'B', day_index: 1 });
      const c = (await addItem(workout, { name: 'C' })).data;
      const res = await api('PATCH', `/api/exercises/${a.id}/move`, { token: personal.token, body: { direction: 'down' } });
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.filter((e) => e.day_index === null).map((e) => e.name), ['C', 'A']);
      void c;
    });
  });

  describe('execução por dia', () => {
    let workout;
    let monday;
    let tuesday;

    before(async () => {
      workout = await createWorkout({ name: 'Semana ABC', period: 'week' });
      monday = [
        (await addItem(workout, { name: 'Supino reto', day_index: 1 })).data,
        (await addItem(workout, { name: 'Tríceps pulley', day_index: 1, min_series: 4, min_reps: 12 })).data,
      ];
      tuesday = [(await addItem(workout, { name: 'Puxada frontal', day_index: 2 })).data];
      await addItem(workout, { type: 'cardio', name: 'Esteira', duration_min: 20, day_index: 3, min_series: undefined, min_reps: undefined });
      await activate(workout);
    });

    const start = (body, token = student.token) => api('POST', `/api/workouts/${workout.id}/execute`, { token, body });

    it('treino com calendário exige o dia', async () => {
      const res = await start();
      assert.equal(res.status, 400);
      assert.match(res.body.error, /dia/i);
    });

    it('valida o dia informado', async () => {
      assert.equal((await start({ day: 0 })).status, 400);
      assert.equal((await start({ day: 99 })).status, 400);
      assert.equal((await start({ day: 'segunda' })).status, 400);
      assert.equal((await start({ day: 9 })).status, 400, 'fora de 1-7 num treino semanal');
    });

    it('traz só os exercícios de musculação do dia escolhido', async () => {
      const res = await start({ day: 1 });
      assert.equal(res.status, 201);
      assert.equal(res.data.execution.day_index, 1);
      assert.deepEqual(res.data.exercises.map((e) => e.name), ['Supino reto', 'Tríceps pulley']);

      const other = await start({ day: 2 });
      assert.deepEqual(other.data.exercises.map((e) => e.name), ['Puxada frontal']);
      assert.notEqual(other.data.execution.id, res.data.execution.id, 'cada dia tem a própria execução');
    });

    it('dia sem exercícios de musculação → 404 (descanso ou só cardio)', async () => {
      assert.equal((await start({ day: 5 })).status, 404);
      assert.equal((await start({ day: 3 })).status, 404, 'o dia 3 só tem cardio');
    });

    it('retoma a execução em andamento do mesmo dia', async () => {
      const first = await start({ day: 1 });
      const again = await start({ day: 1 });
      assert.equal(again.status, 200);
      assert.equal(again.data.resumed, true);
      assert.equal(again.data.execution.id, first.data.execution.id);
    });

    it('não permite registrar exercício de outro dia na execução', async () => {
      const exec = (await start({ day: 1 })).data.execution;
      const body = (exercise) => ({ token: student.token, body: { exercise_id: exercise.id, series_done: 1, reps_done: 10, load: 20 } });
      assert.equal((await api('POST', `/api/executions/${exec.id}/record`, body(tuesday[0]))).status, 404);
      assert.equal((await api('POST', `/api/executions/${exec.id}/record`, body(monday[0]))).status, 201);
    });

    it('o resumo compara só com os exercícios do dia', async () => {
      const solo = await registerStudent();
      await link(solo, personal);
      const exec = (await start({ day: 1 }, solo.token)).data.execution;
      await api('POST', `/api/executions/${exec.id}/record`, { token: solo.token, body: { exercise_id: monday[0].id, series_done: 3, reps_done: 10, load: 30 } });
      const finished = await api('POST', `/api/executions/${exec.id}/finish`, { token: solo.token });
      assert.equal(finished.data.exercises_total, 2, 'só os 2 exercícios de segunda');
      assert.deepEqual(finished.data.items.map((i) => i.name), ['Supino reto', 'Tríceps pulley']);
      assert.equal(finished.data.exercises_completed, 1);
      assert.equal(finished.data.execution.day_index, 1);
    });

    it('o histórico informa o dia e o tipo de período', async () => {
      const solo = await registerStudent();
      await link(solo, personal);
      const exec = (await start({ day: 2 }, solo.token)).data.execution;
      await api('POST', `/api/executions/${exec.id}/finish`, { token: solo.token });
      const history = await api('GET', '/api/executions/history', { token: solo.token });
      assert.equal(history.data[0].day_index, 2);
      assert.equal(history.data[0].workout_period, 'week');
    });

    it('o aluno recebe day_index dos itens e o mês de referência ao ver o treino', async () => {
      const detail = await api('GET', `/api/workouts/${workout.id}`, { token: student.token });
      assert.deepEqual(detail.data.exercises.map((e) => e.day_index), [1, 1, 2, 3]);
      assert.equal(detail.data.reference_month, null);
    });

    it('treino sem calendário continua executando tudo e ignora o dia', async () => {
      const legacy = await createWorkout({ name: 'Antigo', period: 'week' });
      await addItem(legacy, { name: 'A' });
      await addItem(legacy, { name: 'B' });
      await activate(legacy);
      const res = await api('POST', `/api/workouts/${legacy.id}/execute`, { token: student.token });
      assert.equal(res.status, 201);
      assert.equal(res.data.execution.day_index, null);
      assert.deepEqual(res.data.exercises.map((e) => e.name), ['A', 'B']);

      const withDay = await api('POST', `/api/workouts/${legacy.id}/execute`, { token: student.token, body: { day: 3 } });
      assert.equal(withDay.status, 200, 'retoma a mesma execução, o dia é ignorado');
      assert.equal(withDay.data.execution.id, res.data.execution.id);
    });
  });
});
