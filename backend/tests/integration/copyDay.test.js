const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal } = require('../helpers');

describe('copiar dia para outros dias', () => {
  let personal;
  let other;

  const createWorkout = async (body = { name: 'Semanal', period: 'week' }) =>
    (await api('POST', '/api/workouts', { token: personal.token, body })).data;
  // Cardio não aceita séries/repetições: só musculação recebe o padrão
  const addItem = (workout, body) =>
    api('POST', `/api/workouts/${workout.id}/exercises`, {
      token: personal.token,
      body: body.type === 'cardio' ? body : { min_series: 3, min_reps: 10, ...body },
    });
  const copy = (workout, body, token = personal.token) =>
    api('POST', `/api/workouts/${workout.id}/days/copy`, { token, body });
  const onDay = (items, day) => items.filter((item) => item.day_index === day);

  before(async () => {
    await startServer();
    personal = await registerPersonal();
    other = await registerPersonal();
  });
  after(stopServer);

  it('soma os itens do dia de origem aos dias de destino, mantendo a ordem', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    await addItem(workout, { name: 'Crucifixo', day_index: 1 });
    await addItem(workout, { name: 'Esteira', type: 'cardio', duration_min: 20, cardio_moment: 'post_workout', day_index: 1 });

    const res = await copy(workout, { from_day: 1, to_days: [2, 4] });
    assert.equal(res.status, 200);
    assert.equal(res.data.copied, 6);
    assert.equal(res.data.removed, 0);

    const items = res.data.exercises;
    assert.deepEqual(onDay(items, 2).map((i) => i.name), ['Supino', 'Crucifixo', 'Esteira']);
    assert.deepEqual(onDay(items, 4).map((i) => i.name), ['Supino', 'Crucifixo', 'Esteira']);
    assert.equal(onDay(items, 1).length, 3, 'dia de origem continua igual');

    const cardio = onDay(items, 4).find((i) => i.name === 'Esteira');
    assert.equal(cardio.type, 'cardio');
    assert.equal(cardio.duration_min, 20);
    assert.equal(cardio.cardio_moment, 'post_workout');
    assert.equal(cardio.min_series, null, 'cardio não copia séries');

    const orders = items.map((i) => i.order);
    assert.equal(new Set(orders).size, orders.length, 'posições únicas no treino');
  });

  it('soma aos itens que o dia de destino já tinha (modo padrão)', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    await addItem(workout, { name: 'Agachamento', day_index: 3 });

    const res = await copy(workout, { from_day: 1, to_days: [3] });
    assert.equal(res.status, 200);
    assert.deepEqual(onDay(res.data.exercises, 3).map((i) => i.name), ['Agachamento', 'Supino']);
  });

  it('substitui os itens dos dias de destino quando mode = replace', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    await addItem(workout, { name: 'Agachamento', day_index: 3 });
    await addItem(workout, { name: 'Remada', day_index: 3 });
    await addItem(workout, { name: 'Rosca', day_index: 5 });

    const res = await copy(workout, { from_day: 1, to_days: [3, 5], mode: 'replace' });
    assert.equal(res.status, 200);
    assert.equal(res.data.removed, 3);
    assert.deepEqual(onDay(res.data.exercises, 3).map((i) => i.name), ['Supino']);
    assert.deepEqual(onDay(res.data.exercises, 5).map((i) => i.name), ['Supino']);
    assert.equal(res.body.message, 'Dia substituído com sucesso');
  });

  it('não copia a origem para ela mesma', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    const res = await copy(workout, { from_day: 1, to_days: [1, 2] });
    assert.equal(res.status, 400);
  });

  it('recusa dia de origem sem exercícios', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    const res = await copy(workout, { from_day: 6, to_days: [2] });
    assert.equal(res.status, 400);
    assert.match(res.body.error || res.body.message, /não tem exercícios/);
  });

  it('valida os dias conforme o calendário (semanal 1-7; mensal até o último dia do mês)', async () => {
    const week = await createWorkout();
    await addItem(week, { name: 'Supino', day_index: 1 });
    assert.equal((await copy(week, { from_day: 1, to_days: [8] })).status, 400);
    assert.equal((await copy(week, { from_day: 1, to_days: [] })).status, 400);
    assert.equal((await copy(week, { from_day: 1, to_days: [2, 2] })).status, 400);

    const month = await createWorkout({ name: 'Mensal', period: 'month', reference_month: '2026-02' });
    await addItem(month, { name: 'Supino', day_index: 1 });
    assert.equal((await copy(month, { from_day: 1, to_days: [28] })).status, 200);
    assert.equal((await copy(month, { from_day: 1, to_days: [29] })).status, 400, 'fevereiro de 2026 tem 28 dias');
  });

  it('não permite copiar em treino de outro personal', async () => {
    const workout = await createWorkout();
    await addItem(workout, { name: 'Supino', day_index: 1 });
    const res = await copy(workout, { from_day: 1, to_days: [2] }, other.token);
    assert.equal(res.status, 404);
  });

  it('exige personal autenticado', async () => {
    const workout = await createWorkout();
    const res = await api('POST', `/api/workouts/${workout.id}/days/copy`, { body: { from_day: 1, to_days: [2] } });
    assert.equal(res.status, 401);
  });
});
