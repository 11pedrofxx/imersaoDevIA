const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout } = require('../helpers');

describe('execução de treino e records', () => {
  let personal;
  let student;
  let workout;
  let supino;
  let remada;

  const start = () => api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token });
  const record = (executionId, exercise, body) =>
    api('POST', `/api/executions/${executionId}/record`, { token: student.token, body: { exercise_id: exercise.id, series_done: 1, reps_done: 10, load: 20, ...body } });

  before(async () => {
    await startServer();
    personal = await registerPersonal();
    student = await registerStudent();
    await link(student, personal);
    const created = await createWorkout(personal, {
      name: 'Treino de execução',
      exercises: [{ name: 'Supino reto', min_series: 3, min_reps: 10 }, { name: 'Remada curvada', min_series: 2, min_reps: 8 }],
    });
    workout = created.workout;
    [supino, remada] = created.exercises;
  });
  after(stopServer);

  it('iniciar cria a execução; iniciar de novo retoma a mesma (200)', async () => {
    const first = await start();
    assert.equal(first.status, 201);
    assert.equal(first.data.resumed, false);
    assert.deepEqual(first.data.exercises.map((e) => e.name), ['Supino reto', 'Remada curvada']);

    const again = await start();
    assert.equal(again.status, 200);
    assert.equal(again.data.resumed, true);
    assert.equal(again.data.execution.id, first.data.execution.id);
  });

  it('treino inativo ou inexistente não pode ser executado', async () => {
    const inactive = await createWorkout(personal, { name: 'Inativo', exercises: [{ name: 'A' }] });
    await api('PATCH', `/api/workouts/${inactive.workout.id}/status`, { token: personal.token, body: { status: 'inactive' } });
    assert.equal((await api('POST', `/api/workouts/${inactive.workout.id}/execute`, { token: student.token })).status, 404);
    assert.equal((await api('POST', '/api/workouts/99999999/execute', { token: student.token })).status, 404);
  });

  it('registrar série valida limites e exige exercício do treino', async () => {
    const { execution } = (await start()).data;
    assert.equal((await record(execution.id, supino, { series_done: 0 })).status, 400);
    assert.equal((await record(execution.id, supino, { series_done: 51 })).status, 400);
    assert.equal((await record(execution.id, supino, { reps_done: 1001 })).status, 400);
    assert.equal((await record(execution.id, supino, { load: -5 })).status, 400);
    assert.equal((await record(execution.id, supino, { load: 1000 })).status, 400);
    assert.equal((await record(execution.id, { id: 99999999 }, {})).status, 404);

    const otherWorkout = await createWorkout(personal, { exercises: [{ name: 'De outro treino' }] });
    assert.equal((await record(execution.id, otherWorkout.exercises[0], {})).status, 404);
  });

  it('regra de record: a carga vem primeiro; em carga igual, mais repetições', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const run = async (steps) => {
      const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
      const results = [];
      for (const [load, reps] of steps) {
        const res = await api('POST', `/api/executions/${execution.id}/record`, {
          token: solo.token,
          body: { exercise_id: supino.id, series_done: 1, reps_done: reps, load },
        });
        results.push(res.data.is_new_record);
      }
      return results;
    };

    // 20×7 (primeiro: record), 25×5 (carga maior: record), 20×20 (carga menor: não), 25×6 (mesma carga, mais reps: record), 25×6 (igual: não)
    assert.deepEqual(await run([[20, 7], [25, 5], [20, 20], [25, 6], [25, 6]]), [true, true, false, true, false]);

    const records = await api('GET', '/api/records', { token: solo.token });
    assert.equal(records.data.length, 1);
    assert.equal(Number(records.data[0].best_load), 25);
    assert.equal(records.data[0].best_reps, 6);
  });

  it('novo record informa o anterior', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
    const body = (load) => ({ token: solo.token, body: { exercise_id: remada.id, series_done: 1, reps_done: 8, load } });
    const first = await api('POST', `/api/executions/${execution.id}/record`, body(30));
    assert.equal(first.data.best.previous, null);
    const second = await api('POST', `/api/executions/${execution.id}/record`, body(35));
    assert.equal(Number(second.data.best.previous.best_load), 30);
    assert.equal(Number(second.data.best.current.best_load), 35);
  });

  it('finalizar devolve o resumo com os mínimos por exercício', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
    // Supino: mínimo 3×10 → fez 3 séries de 10 (cumpre). Remada: mínimo 2×8 → fez 1 série de 8 (não cumpre)
    await api('POST', `/api/executions/${execution.id}/record`, { token: solo.token, body: { exercise_id: supino.id, series_done: 3, reps_done: 10, load: 40 } });
    await api('POST', `/api/executions/${execution.id}/record`, { token: solo.token, body: { exercise_id: remada.id, series_done: 1, reps_done: 8, load: 30 } });

    const finished = await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token });
    assert.equal(finished.status, 200);
    assert.equal(finished.data.exercises_total, 2);
    assert.equal(finished.data.exercises_completed, 2);
    const byName = Object.fromEntries(finished.data.items.map((i) => [i.name, i]));
    assert.equal(byName['Supino reto'].meets_minimum, true);
    assert.equal(byName['Remada curvada'].meets_minimum, false);
    assert.ok(finished.data.duration >= 0);
  });

  it('exercício não feito conta como não concluído', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
    const finished = await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token });
    assert.equal(finished.data.exercises_completed, 0);
    assert.ok(finished.data.items.every((i) => i.completed === false && i.meets_minimum === false));
  });

  it('execução finalizada não aceita novos registros nem nova finalização (409)', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
    await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token });
    const late = await api('POST', `/api/executions/${execution.id}/record`, { token: solo.token, body: { exercise_id: supino.id, series_done: 1, reps_done: 10, load: 20 } });
    assert.equal(late.status, 409);
    assert.equal((await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token })).status, 409);
  });

  it('depois de finalizar, iniciar cria uma execução nova', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const first = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data.execution;
    await api('POST', `/api/executions/${first.id}/finish`, { token: solo.token });
    const second = await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token });
    assert.equal(second.status, 201);
    assert.notEqual(second.data.execution.id, first.id);
  });

  it('histórico lista só execuções finalizadas, da mais recente para a mais antiga', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    const ids = [];
    for (let i = 0; i < 2; i++) {
      const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
      await api('POST', `/api/executions/${execution.id}/record`, { token: solo.token, body: { exercise_id: supino.id, series_done: 1, reps_done: 10, load: 20 + i } });
      await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token });
      ids.push(execution.id);
    }
    await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token }); // em andamento: não entra

    const history = await api('GET', '/api/executions/history', { token: solo.token });
    assert.deepEqual(history.data.map((e) => e.id), [ids[1], ids[0]]);
    assert.equal(history.data[0].workout_name, 'Treino de execução');
    assert.equal(Number(history.data[0].exercises_done), 1);
  });

  it('detalhe do record traz o exercício, o melhor registro e as tentativas', async () => {
    const solo = await registerStudent();
    await link(solo, personal);
    for (const load of [10, 15, 20]) {
      const { execution } = (await api('POST', `/api/workouts/${workout.id}/execute`, { token: solo.token })).data;
      await api('POST', `/api/executions/${execution.id}/record`, { token: solo.token, body: { exercise_id: supino.id, series_done: 1, reps_done: 10, load } });
      await api('POST', `/api/executions/${execution.id}/finish`, { token: solo.token });
    }
    const details = await api('GET', `/api/records/${supino.id}`, { token: solo.token });
    assert.equal(details.data.exercise.name, 'Supino reto');
    assert.equal(Number(details.data.best.best_load), 20);
    assert.deepEqual(details.data.attempts.map((a) => Number(a.load)), [20, 15, 10], 'mais recente primeiro');
    assert.equal((await api('GET', `/api/records/${remada.id}`, { token: solo.token })).status, 404, 'sem record neste exercício');
  });
});
