const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout } = require('../helpers');

// Cada usuário só enxerga e altera o que é seu. Recusas de acesso devolvem 404 (não revelam que o recurso existe).
describe('autorização (IDOR e papéis)', () => {
  let owner;
  let other;
  let linked;
  let stranger;
  let workout;
  let exercise;
  let execution;

  before(async () => {
    await startServer();
    owner = await registerPersonal('Dono');
    other = await registerPersonal('Outro Personal');
    linked = await registerStudent('Aluno Vinculado');
    stranger = await registerStudent('Aluno Estranho');
    await link(linked, owner);

    const created = await createWorkout(owner, { name: 'Treino do Dono', exercises: [{ name: 'Supino reto' }] });
    workout = created.workout;
    exercise = created.exercises[0];

    const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: linked.token });
    execution = started.data.execution;
  });
  after(stopServer);

  it('outro personal não lê, edita, arquiva nem exclui o treino', async () => {
    assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: other.token })).status, 404);
    assert.equal((await api('PUT', `/api/workouts/${workout.id}`, { token: other.token, body: { name: 'Hack' } })).status, 404);
    assert.equal((await api('PATCH', `/api/workouts/${workout.id}/status`, { token: other.token, body: { status: 'archived' } })).status, 404);
    assert.equal((await api('DELETE', `/api/workouts/${workout.id}`, { token: other.token })).status, 404);
    const unchanged = await api('GET', `/api/workouts/${workout.id}`, { token: owner.token });
    assert.equal(unchanged.data.name, 'Treino do Dono');
  });

  it('outro personal não mexe nos exercícios do treino', async () => {
    assert.equal((await api('GET', `/api/workouts/${workout.id}/exercises`, { token: other.token })).status, 404);
    assert.equal((await api('POST', `/api/workouts/${workout.id}/exercises`, { token: other.token, body: { name: 'X', min_series: 3, min_reps: 10 } })).status, 404);
    assert.equal((await api('PUT', `/api/exercises/${exercise.id}`, { token: other.token, body: { name: 'Hack' } })).status, 404);
    assert.equal((await api('PATCH', `/api/exercises/${exercise.id}/move`, { token: other.token, body: { direction: 'down' } })).status, 404);
    assert.equal((await api('DELETE', `/api/exercises/${exercise.id}`, { token: other.token })).status, 404);
  });

  it('aluno não vinculado não lê nem executa o treino', async () => {
    assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: stranger.token })).status, 404);
    assert.equal((await api('POST', `/api/workouts/${workout.id}/execute`, { token: stranger.token })).status, 404);
    assert.equal((await api('GET', `/api/workouts/personal/${owner.personal.id}`, { token: stranger.token })).status, 404);
  });

  it('aluno não registra nem finaliza a execução de outro aluno', async () => {
    const record = await api('POST', `/api/executions/${execution.id}/record`, {
      token: stranger.token,
      body: { exercise_id: exercise.id, series_done: 1, reps_done: 10, load: 20 },
    });
    assert.equal(record.status, 404);
    assert.equal((await api('POST', `/api/executions/${execution.id}/finish`, { token: stranger.token })).status, 404);
  });

  it('records e histórico são só do próprio aluno', async () => {
    await api('POST', `/api/executions/${execution.id}/record`, {
      token: linked.token,
      body: { exercise_id: exercise.id, series_done: 1, reps_done: 10, load: 20 },
    });
    assert.equal((await api('GET', '/api/records', { token: stranger.token })).data.length, 0);
    assert.equal((await api('GET', `/api/records/${exercise.id}`, { token: stranger.token })).status, 404);
    assert.equal((await api('GET', '/api/records', { token: linked.token })).data.length, 1);
  });

  it('personal não remove aluno de outro personal; aluno não se desvincula de quem não é dele', async () => {
    assert.equal((await api('DELETE', `/api/personals/remove-student/${linked.student.id}`, { token: other.token })).status, 404);
    assert.equal((await api('POST', `/api/personals/unlink-student/${owner.personal.id}`, { token: stranger.token })).status, 404);
    const stillLinked = await api('GET', '/api/students/my-personals', { token: linked.token });
    assert.equal(stillLinked.data.length, 1);
  });

  it('rotas de personal recusam aluno e rotas de aluno recusam personal', async () => {
    assert.equal((await api('GET', '/api/workouts', { token: linked.token })).status, 401);
    assert.equal((await api('POST', '/api/workouts', { token: linked.token, body: { name: 'x', period: 'week' } })).status, 401);
    assert.equal((await api('GET', '/api/personals/my-students', { token: linked.token })).status, 401);
    assert.equal((await api('GET', '/api/exercise-catalog', { token: linked.token })).status, 401);
    assert.equal((await api('POST', `/api/workouts/${workout.id}/execute`, { token: owner.token })).status, 401);
    assert.equal((await api('GET', '/api/records', { token: owner.token })).status, 401);
    assert.equal((await api('GET', '/api/students/my-personals', { token: owner.token })).status, 401);
  });

  it('ids malformados → 400; inexistentes → 404', async () => {
    assert.equal((await api('GET', '/api/workouts/abc', { token: owner.token })).status, 400);
    assert.equal((await api('GET', '/api/workouts/1 OR 1=1', { token: owner.token })).status, 400);
    assert.equal((await api('GET', '/api/workouts/0', { token: owner.token })).status, 400);
    assert.equal((await api('GET', '/api/workouts/99999999', { token: owner.token })).status, 404);
  });
});
