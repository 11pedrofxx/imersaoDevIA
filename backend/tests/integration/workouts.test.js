const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout } = require('../helpers');

describe('treinos e exercícios', () => {
  let personal;

  before(async () => {
    await startServer();
    personal = await registerPersonal();
  });
  after(stopServer);

  it('cria treino e valida nome, período e tamanho dos textos', async () => {
    const ok = await api('POST', '/api/workouts', { token: personal.token, body: { name: 'Treino A', period: 'week', description: 'Peito' } });
    assert.equal(ok.status, 201);
    assert.equal(ok.data.period, 'week');

    for (const body of [{ period: 'week' }, { name: 'x' }, { name: 'x', period: 'ano' }, { name: '', period: 'week' }, { name: 'x'.repeat(256), period: 'week' }]) {
      assert.equal((await api('POST', '/api/workouts', { token: personal.token, body })).status, 400, JSON.stringify(body).slice(0, 40));
    }
  });

  it('lista meus treinos, com filtro por status e contagem de exercícios', async () => {
    const { workout } = await createWorkout(personal, { name: 'Com exercícios', exercises: [{ name: 'A' }, { name: 'B' }], active: false });
    const all = await api('GET', '/api/workouts', { token: personal.token });
    const found = all.data.find((w) => w.id === workout.id);
    assert.equal(found.exercise_count, 2);

    const active = await api('GET', '/api/workouts?status=active', { token: personal.token });
    assert.ok(active.data.every((w) => w.status === 'active'));
    assert.equal((await api('GET', '/api/workouts?status=qualquer', { token: personal.token })).status, 400);
  });

  it('edita, muda o status e exclui o treino', async () => {
    const { workout } = await createWorkout(personal, { name: 'Antes', active: false });
    const updated = await api('PUT', `/api/workouts/${workout.id}`, { token: personal.token, body: { name: 'Depois' } });
    assert.equal(updated.data.name, 'Depois');

    const archived = await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'archived' } });
    assert.equal(archived.status, 200);
    assert.equal((await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'rascunho' } })).status, 400);

    assert.equal((await api('DELETE', `/api/workouts/${workout.id}`, { token: personal.token })).status, 200);
    assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: personal.token })).status, 404);
  });

  it('exercícios entram no fim, na ordem; posição ocupada → 409', async () => {
    const { workout } = await createWorkout(personal, { active: false });
    const add = (body) => api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body });

    const first = (await add({ name: 'Primeiro', min_series: 3, min_reps: 10 })).data;
    const second = (await add({ name: 'Segundo', min_series: 3, min_reps: 10 })).data;
    assert.deepEqual([first.order, second.order], [1, 2]);

    assert.equal((await add({ name: 'Conflito', min_series: 3, min_reps: 10, order: 1 })).status, 409);
    assert.equal((await add({ name: 'Sem séries' })).status, 400);

    const edited = await api('PUT', `/api/exercises/${first.id}`, { token: personal.token, body: { min_series: 5, notes: 'Cadência lenta' } });
    assert.equal(edited.data.min_series, 5);
    assert.equal(edited.data.notes, 'Cadência lenta');

    assert.equal((await api('DELETE', `/api/exercises/${second.id}`, { token: personal.token })).status, 200);
    const list = await api('GET', `/api/workouts/${workout.id}/exercises`, { token: personal.token });
    assert.deepEqual(list.data.map((e) => e.name), ['Primeiro']);
  });

  it('o aluno vê só treinos ativos do personal vinculado; arquivados e inativos somem', async () => {
    const student = await registerStudent();
    const owner = await registerPersonal();
    await link(student, owner);

    const active = await createWorkout(owner, { name: 'Ativo', exercises: [{ name: 'A' }] });
    const archived = await createWorkout(owner, { name: 'Arquivado', exercises: [{ name: 'A' }] });
    await api('PATCH', `/api/workouts/${archived.workout.id}/status`, { token: owner.token, body: { status: 'archived' } });

    const list = await api('GET', `/api/workouts/personal/${owner.personal.id}`, { token: student.token });
    assert.deepEqual(list.data.map((w) => w.name), ['Ativo']);

    assert.equal((await api('GET', `/api/workouts/${active.workout.id}`, { token: student.token })).status, 200);
    assert.equal((await api('GET', `/api/workouts/${archived.workout.id}`, { token: student.token })).status, 404);
  });

  it('excluir o treino apaga os exercícios junto (cascata)', async () => {
    const { workout, exercises } = await createWorkout(personal, { exercises: [{ name: 'A' }], active: false });
    await api('DELETE', `/api/workouts/${workout.id}`, { token: personal.token });
    assert.equal((await api('PUT', `/api/exercises/${exercises[0].id}`, { token: personal.token, body: { name: 'x' } })).status, 404);
  });
});
