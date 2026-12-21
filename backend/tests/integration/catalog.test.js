const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout } = require('../helpers');
const CatalogService = require('../../src/services/catalogService');

describe('catálogo, cardio e ordem dos itens', () => {
  let personal;
  let student;
  let workout;

  before(async () => {
    await startServer();
    await CatalogService.seed();
    personal = await registerPersonal();
    student = await registerStudent();
    await link(student, personal);
    workout = (await createWorkout(personal, { active: false })).workout;
  });
  after(stopServer);

  const add = (body, token = personal.token) => api('POST', `/api/workouts/${workout.id}/exercises`, { token, body });
  const names = async () => (await api('GET', `/api/workouts/${workout.id}/exercises`, { token: personal.token })).data.map((e) => e.name);

  it('catálogo: 90 itens para o personal; aluno e anônimo não acessam; seed é idempotente', async () => {
    const res = await api('GET', '/api/exercise-catalog', { token: personal.token });
    assert.equal(res.status, 200);
    assert.equal(res.data.length, 90);
    assert.equal((await api('GET', '/api/exercise-catalog', { token: student.token })).status, 401);
    assert.equal((await api('GET', '/api/exercise-catalog')).status, 401);

    await CatalogService.seed();
    assert.equal((await api('GET', '/api/exercise-catalog', { token: personal.token })).data.length, 90);
  });

  it('cardio: cria com defaults, guarda os campos e devolve números', async () => {
    const minimal = await add({ type: 'cardio', name: 'Esteira', duration_min: 20 });
    assert.equal(minimal.status, 201);
    assert.equal(minimal.data.type, 'cardio');
    assert.equal(minimal.data.cardio_moment, 'post_workout');
    assert.equal(minimal.data.min_series, null);

    const full = await add({ type: 'cardio', name: 'Bicicleta ergométrica', duration_min: 30, distance_km: 12.5, intensity: 'PSE 6', target_hr: 140, cardio_moment: 'warmup', notes: 'Cadência 80' });
    assert.equal(full.data.distance_km, 12.5);
    assert.equal(full.data.target_hr, 140);
    assert.equal(full.data.cardio_moment, 'warmup');
  });

  it('cardio: validações de tipo e faixas', async () => {
    for (const body of [
      { type: 'cardio', name: 'E' },
      { type: 'cardio', name: 'E', duration_min: 20, min_series: 3 },
      { type: 'cardio', name: 'E', duration_min: 0 },
      { type: 'cardio', name: 'E', duration_min: 601 },
      { type: 'cardio', name: 'E', duration_min: 20, target_hr: 20 },
      { type: 'cardio', name: 'E', duration_min: 20, cardio_moment: 'noite' },
      { name: 'S', min_series: 3, min_reps: 10, duration_min: 20 },
      { type: 'yoga', name: 'Y', duration_min: 20 },
    ]) {
      assert.equal((await add(body)).status, 400, JSON.stringify(body));
    }
  });

  it('editar: cardio aceita campos de cardio; musculação recusa; opcionais podem ser limpos', async () => {
    const cardio = (await add({ type: 'cardio', name: 'Remo', duration_min: 15, distance_km: 3, target_hr: 130 })).data;
    const edited = await api('PUT', `/api/exercises/${cardio.id}`, { token: personal.token, body: { duration_min: 25, distance_km: null, target_hr: null, intensity: '' } });
    assert.equal(edited.data.duration_min, 25);
    assert.equal(edited.data.distance_km, null);
    assert.equal(edited.data.intensity, null);
    assert.equal((await api('PUT', `/api/exercises/${cardio.id}`, { token: personal.token, body: { min_series: 4 } })).status, 400);

    const strength = (await add({ name: 'Rosca direta', min_series: 3, min_reps: 12 })).data;
    assert.equal((await api('PUT', `/api/exercises/${strength.id}`, { token: personal.token, body: { duration_min: 10 } })).status, 400);
    assert.equal((await api('PUT', `/api/exercises/${strength.id}`, { token: personal.token, body: { min_series: 4 } })).status, 200);
  });

  it('mover troca com o vizinho; extremos devolvem 409; posições seguem únicas', async () => {
    const w = (await createWorkout(personal, { active: false })).workout;
    const mk = async (body) => (await api('POST', `/api/workouts/${w.id}/exercises`, { token: personal.token, body })).data;
    const a = await mk({ name: 'A', min_series: 3, min_reps: 10 });
    const b = await mk({ type: 'cardio', name: 'B', duration_min: 10 });
    const c = await mk({ name: 'C', min_series: 3, min_reps: 10 });
    const list = async () => (await api('GET', `/api/workouts/${w.id}/exercises`, { token: personal.token })).data;
    const move = (id, direction) => api('PATCH', `/api/exercises/${id}/move`, { token: personal.token, body: { direction } });

    assert.deepEqual((await move(a.id, 'down')).data.map((e) => e.name), ['B', 'A', 'C']);
    assert.deepEqual((await move(c.id, 'up')).data.map((e) => e.name), ['B', 'C', 'A']);
    assert.equal((await move(b.id, 'up')).status, 409);
    assert.equal((await move(a.id, 'down')).status, 409);
    assert.equal((await move(a.id, 'lado')).status, 400);

    const orders = (await list()).map((e) => e.order);
    assert.deepEqual(orders, [1, 2, 3]);
  });

  it('o aluno vê o cardio no treino, mas a execução considera só musculação', async () => {
    const { workout: w, exercises } = await createWorkout(personal, { exercises: [{ name: 'Supino reto' }] });
    const cardio = (await api('POST', `/api/workouts/${w.id}/exercises`, { token: personal.token, body: { type: 'cardio', name: 'Esteira', duration_min: 20 } })).data;

    const detail = await api('GET', `/api/workouts/${w.id}`, { token: student.token });
    assert.equal(detail.data.exercises.length, 2);
    assert.ok(detail.data.exercises.some((e) => e.type === 'cardio' && e.duration_min === 20));

    const started = await api('POST', `/api/workouts/${w.id}/execute`, { token: student.token });
    assert.deepEqual(started.data.exercises.map((e) => e.name), ['Supino reto']);

    const executionId = started.data.execution.id;
    const onCardio = await api('POST', `/api/executions/${executionId}/record`, { token: student.token, body: { exercise_id: cardio.id, series_done: 1, reps_done: 10, load: 0 } });
    assert.equal(onCardio.status, 404);

    await api('POST', `/api/executions/${executionId}/record`, { token: student.token, body: { exercise_id: exercises[0].id, series_done: 1, reps_done: 10, load: 20 } });
    const finished = await api('POST', `/api/executions/${executionId}/finish`, { token: student.token });
    assert.equal(finished.data.exercises_total, 1);
    assert.equal(finished.data.items.length, 1);
  });

  it('remover cardio funciona como qualquer item', async () => {
    const item = (await add({ type: 'cardio', name: 'HIIT', duration_min: 12 })).data;
    assert.ok((await names()).includes('HIIT'));
    assert.equal((await api('DELETE', `/api/exercises/${item.id}`, { token: personal.token })).status, 200);
    assert.equal((await names()).includes('HIIT'), false);
  });
});
