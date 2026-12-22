const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
  startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout, assign, studentIdOf,
} = require('../helpers');

// Todos os treinos aqui nascem sem alunos (assign: false): quem recebe cada treino é decidido no teste
const create = (personal, options = {}) => createWorkout(personal, { assign: false, ...options });
const studentList = async (student, personal) => {
  const mine = (await api('GET', '/api/students/my-personals', { token: student.token })).data;
  const { personal_id: personalId } = mine.find((item) => item.personal_id) || mine[0];
  return api('GET', `/api/workouts/personal/${personalId}`, { token: student.token });
};
const notificationsOf = async (user) => (await api('GET', '/api/notifications', { token: user.token })).data.items;
const putStudents = (personal, workout, ids) =>
  api('PUT', `/api/workouts/${workout.id}/students`, { token: personal.token, body: { student_ids: ids } });

describe('atribuição de treinos a alunos', () => {
  before(startServer);
  after(stopServer);

  describe('o aluno só vê treinos atribuídos a ele', () => {
    it('treino novo nasce sem alunos: o aluno vinculado não vê, não abre, não executa nem pede sugestões', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      const { workout } = await create(personal, { exercises: [{ name: 'Supino' }] });

      assert.deepEqual((await studentList(student, personal)).data, []);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: student.token })).status, 404);
      assert.equal((await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token, body: {} })).status, 404);
      assert.equal((await api('GET', `/api/executions/suggestions/${workout.id}`, { token: student.token })).status, 404);
    });

    it('atribuir a um aluno libera só para ele; o outro aluno vinculado continua sem ver', async () => {
      const personal = await registerPersonal();
      const maria = await registerStudent('Maria');
      const joao = await registerStudent('João');
      await link(maria, personal, { assign: false });
      await link(joao, personal, { assign: false });
      const { workout } = await create(personal, { name: 'Treino da Maria', exercises: [{ name: 'Supino' }] });

      const res = await assign(personal, workout, [maria]);
      assert.equal(res.status, 200);
      assert.equal(res.data.added, 1);
      assert.deepEqual(res.data.students.map((s) => s.name), ['Maria']);

      const mine = await studentList(maria, personal);
      assert.deepEqual(mine.data.map((w) => w.name), ['Treino da Maria']);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: maria.token })).status, 200);
      assert.equal((await api('POST', `/api/workouts/${workout.id}/execute`, { token: maria.token, body: {} })).status, 201);

      assert.deepEqual((await studentList(joao, personal)).data, []);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: joao.token })).status, 404);
      assert.equal((await api('POST', `/api/workouts/${workout.id}/execute`, { token: joao.token, body: {} })).status, 404);
    });

    it('um treino pode ser de vários alunos; a lista enviada é a lista final', async () => {
      const personal = await registerPersonal();
      const a = await registerStudent('Ana');
      const b = await registerStudent('Bia');
      const c = await registerStudent('Caio');
      for (const s of [a, b, c]) await link(s, personal, { assign: false });
      const { workout } = await create(personal, { exercises: [{ name: 'Supino' }] });

      assert.equal((await assign(personal, workout, [a, b])).data.added, 2);
      assert.equal((await studentList(a, personal)).data.length, 1);
      assert.equal((await studentList(b, personal)).data.length, 1);
      assert.equal((await studentList(c, personal)).data.length, 0);

      // Troca: Bia sai, Caio entra
      const res = await assign(personal, workout, [a, c]);
      assert.equal(res.data.added, 1);
      assert.equal(res.data.removed, 1);
      assert.equal((await studentList(b, personal)).data.length, 0, 'quem saiu deixa de ver');
      assert.equal((await studentList(c, personal)).data.length, 1);

      // Lista vazia tira todo mundo
      assert.equal((await putStudents(personal, workout, [])).data.students.length, 0);
      assert.equal((await studentList(a, personal)).data.length, 0);
    });

    it('treino inativo ou arquivado não aparece, mesmo atribuído', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      const { workout } = await create(personal, { exercises: [{ name: 'Supino' }] });
      await assign(personal, workout, [student]);
      assert.equal((await studentList(student, personal)).data.length, 1);

      await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'archived' } });
      assert.equal((await studentList(student, personal)).data.length, 0);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: student.token })).status, 404);
    });
  });

  describe('o personal vê para quem é o treino', () => {
    it('o detalhe traz os alunos e a lista traz quantos são e o nome do primeiro', async () => {
      const personal = await registerPersonal();
      const maria = await registerStudent('Maria Souza');
      const joao = await registerStudent('João Lima');
      await link(maria, personal, { assign: false });
      await link(joao, personal, { assign: false });
      const { workout: solo } = await create(personal, { name: 'Solo' });
      const { workout: turma } = await create(personal, { name: 'Turma' });
      const { workout: vazio } = await create(personal, { name: 'Vazio' });
      await assign(personal, solo, [maria]);
      await assign(personal, turma, [maria, joao]);

      const detail = (await api('GET', `/api/workouts/${turma.id}`, { token: personal.token })).data;
      assert.deepEqual(detail.students.map((s) => s.name).sort(), ['João Lima', 'Maria Souza']);
      assert.ok(detail.students.every((s) => s.id && s.email));

      const list = (await api('GET', '/api/workouts', { token: personal.token })).data;
      const byName = Object.fromEntries(list.map((w) => [w.name, w]));
      assert.equal(byName.Solo.students_count, 1);
      assert.equal(byName.Solo.first_student_name, 'Maria Souza');
      assert.equal(byName.Turma.students_count, 2);
      assert.equal(byName.Vazio.students_count, 0);
      assert.equal(byName.Vazio.first_student_name, null);
      assert.ok(vazio.id);
    });
  });

  describe('regras e segurança', () => {
    it('recusa aluno que não é vinculado ao personal, e nada é atribuído', async () => {
      const personal = await registerPersonal();
      const mine = await registerStudent();
      await link(mine, personal, { assign: false });
      const { workout } = await create(personal);

      // 999999: id de um aluno que não está entre os alunos deste personal
      const res = await putStudents(personal, workout, [await studentIdOf(personal, mine), 999999]);
      assert.equal(res.status, 400);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: personal.token })).data.students.length, 0, 'é tudo ou nada');
    });

    it('valida o corpo: lista obrigatória, sem repetidos e só números', async () => {
      const personal = await registerPersonal();
      const { workout } = await create(personal);
      const send = (body) => api('PUT', `/api/workouts/${workout.id}/students`, { token: personal.token, body });

      assert.equal((await send({})).status, 400);
      assert.equal((await send({ student_ids: 'x' })).status, 400);
      assert.equal((await send({ student_ids: [1, 1] })).status, 400);
      assert.equal((await send({ student_ids: ['a'] })).status, 400);
    });

    it('outro personal não atribui nem duplica; aluno e anônimo são recusados', async () => {
      const owner = await registerPersonal();
      const other = await registerPersonal();
      const student = await registerStudent();
      await link(student, owner, { assign: false });
      const { workout } = await create(owner);
      const ownerStudentId = await studentIdOf(owner, student);

      assert.equal((await putStudents(other, workout, [ownerStudentId])).status, 404);
      assert.equal((await api('POST', `/api/workouts/${workout.id}/duplicate`, { token: other.token, body: {} })).status, 404);
      assert.equal((await putStudents(student, workout, [ownerStudentId])).status, 401);
      assert.equal((await api('POST', `/api/workouts/${workout.id}/duplicate`, { token: student.token, body: {} })).status, 401);
      assert.equal((await api('PUT', `/api/workouts/${workout.id}/students`, { body: { student_ids: [] } })).status, 401);
    });

    it('quando o vínculo acaba, o aluno deixa de receber os treinos; a execução já feita continua no histórico', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      const { workout, exercises } = await create(personal, { exercises: [{ name: 'Supino' }] });
      await assign(personal, workout, [student]);

      const started = await api('POST', `/api/workouts/${workout.id}/execute`, { token: student.token, body: {} });
      const executionId = started.data.execution.id;
      await api('POST', `/api/executions/${executionId}/record`, {
        token: student.token,
        body: { exercise_id: exercises[0].id, series_done: 1, reps_done: 10, load: 20 },
      });
      assert.equal((await api('POST', `/api/executions/${executionId}/finish`, { token: student.token })).status, 200);

      const studentId = await studentIdOf(personal, student);
      assert.equal((await api('DELETE', `/api/personals/remove-student/${studentId}`, { token: personal.token })).status, 200);

      // Volta a se vincular: não ganha o treino de volta sozinho
      await link(student, personal, { assign: false });
      assert.deepEqual((await studentList(student, personal)).data, []);
      assert.equal((await api('GET', `/api/workouts/${workout.id}`, { token: personal.token })).data.students.length, 0);

      const history = (await api('GET', '/api/executions/history', { token: student.token })).data;
      assert.equal(history.length, 1, 'o histórico do aluno não é apagado');
    });

    it('reativar um treino avisa só os alunos atribuídos', async () => {
      const personal = await registerPersonal();
      const assigned = await registerStudent();
      const other = await registerStudent();
      await link(assigned, personal, { assign: false });
      await link(other, personal, { assign: false });
      const { workout } = await create(personal);
      await assign(personal, workout, [assigned]);
      await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'inactive' } });
      await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'active' } });

      assert.ok((await notificationsOf(assigned)).some((n) => n.type === 'workout_reactivated'));
      assert.equal((await notificationsOf(other)).length, 0);
    });
  });

  describe('duplicar treino', () => {
    it('a cópia leva exercícios, dias e cardio, nasce sem alunos e é independente do original', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      const { workout } = await create(personal, { name: 'Base' });
      await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { name: 'Supino', min_series: 3, min_reps: 10, day_index: 1 } });
      await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { name: 'Esteira', type: 'cardio', duration_min: 20, cardio_moment: 'post_workout', day_index: 1 } });
      await api('POST', `/api/workouts/${workout.id}/exercises`, { token: personal.token, body: { name: 'Remada', min_series: 4, min_reps: 8, day_index: 3 } });
      await assign(personal, workout, [student]);

      const res = await api('POST', `/api/workouts/${workout.id}/duplicate`, { token: personal.token, body: {} });
      assert.equal(res.status, 201);
      const copy = res.data;
      assert.notEqual(copy.id, workout.id);
      assert.equal(copy.name, 'Base (cópia)');
      assert.equal(copy.status, 'active');
      assert.deepEqual(copy.students, [], 'a cópia não herda os alunos');

      const items = (await api('GET', `/api/workouts/${copy.id}/exercises`, { token: personal.token })).data;
      assert.deepEqual(items.map((i) => [i.name, i.type, i.day_index]), [['Supino', 'strength', 1], ['Esteira', 'cardio', 1], ['Remada', 'strength', 3]]);
      assert.equal(items[0].min_series, 3);
      assert.equal(items[1].duration_min, 20);
      assert.equal(items[1].min_series, null);
      assert.equal(new Set(items.map((i) => i.order)).size, 3, 'posições únicas');

      // Independente: mexer na cópia não altera o original
      await api('PUT', `/api/exercises/${items[0].id}`, { token: personal.token, body: { min_series: 5 } });
      const original = (await api('GET', `/api/workouts/${workout.id}/exercises`, { token: personal.token })).data;
      assert.equal(original.find((i) => i.name === 'Supino').min_series, 3);
      assert.equal(original.length, 3);
    });

    it('aceita nome próprio e já atribui aos alunos escolhidos, avisando só eles', async () => {
      const personal = await registerPersonal('Carlos Lima');
      const maria = await registerStudent('Maria');
      const joao = await registerStudent('João');
      await link(maria, personal, { assign: false });
      await link(joao, personal, { assign: false });
      const { workout } = await create(personal, { name: 'Base', exercises: [{ name: 'Supino' }] });

      const res = await api('POST', `/api/workouts/${workout.id}/duplicate`, {
        token: personal.token,
        body: { name: 'Treino do João', student_ids: [await studentIdOf(personal, joao)] },
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.name, 'Treino do João');
      assert.deepEqual(res.data.students.map((s) => s.name), ['João']);

      assert.deepEqual((await studentList(joao, personal)).data.map((w) => w.name), ['Treino do João']);
      assert.deepEqual((await studentList(maria, personal)).data, []);
      assert.ok((await notificationsOf(joao)).some((n) => n.type === 'workout_created' && /Treino do João/.test(n.body)));
      assert.equal((await notificationsOf(maria)).length, 0);
    });

    it('mantém período e mês do treino mensal', async () => {
      const personal = await registerPersonal();
      const month = (await api('POST', '/api/workouts', { token: personal.token, body: { name: 'Mensal', period: 'month', reference_month: '2026-02' } })).data;
      await api('POST', `/api/workouts/${month.id}/exercises`, { token: personal.token, body: { name: 'Supino', min_series: 3, min_reps: 10, day_index: 28 } });

      const copy = (await api('POST', `/api/workouts/${month.id}/duplicate`, { token: personal.token, body: {} })).data;
      assert.equal(copy.period, 'month');
      assert.equal(copy.reference_month, '2026-02');
      assert.equal((await api('GET', `/api/workouts/${copy.id}/exercises`, { token: personal.token })).data[0].day_index, 28);
    });

    it('aluno não vinculado recusa a duplicação inteira: nenhuma cópia é criada', async () => {
      const personal = await registerPersonal();
      const { workout } = await create(personal, { name: 'Base' });
      const before = (await api('GET', '/api/workouts', { token: personal.token })).data.length;

      const res = await api('POST', `/api/workouts/${workout.id}/duplicate`, { token: personal.token, body: { student_ids: [999999] } });
      assert.equal(res.status, 400);
      assert.equal((await api('GET', '/api/workouts', { token: personal.token })).data.length, before);
    });

    it('nome muito longo ganha o sufixo sem estourar 255 caracteres', async () => {
      const personal = await registerPersonal();
      const { workout } = await create(personal, { name: 'N'.repeat(255) });
      const copy = (await api('POST', `/api/workouts/${workout.id}/duplicate`, { token: personal.token, body: {} })).data;
      assert.ok(copy.name.length <= 255);
      assert.ok(copy.name.endsWith('(cópia)'));
    });
  });

  describe('atribuir a partir do aluno', () => {
    const studentWorkouts = (personal, id) => api('GET', `/api/personal/students/${id}/workouts`, { token: personal.token });
    const putWorkouts = (personal, id, ids) => api('PUT', `/api/personal/students/${id}/workouts`, { token: personal.token, body: { workout_ids: ids } });

    it('lista os treinos do aluno, atribui vários de uma vez e a lista enviada é a lista final', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent('Maria');
      await link(student, personal, { assign: false });
      const id = await studentIdOf(personal, student);
      const { workout: a } = await create(personal, { name: 'Treino A', exercises: [{ name: 'Supino' }] });
      const { workout: b } = await create(personal, { name: 'Treino B', exercises: [{ name: 'Remada' }] });

      assert.deepEqual((await studentWorkouts(personal, id)).data, []);

      const res = await putWorkouts(personal, id, [a.id, b.id]);
      assert.equal(res.status, 200);
      assert.equal(res.data.added, 2);
      assert.deepEqual(res.data.workouts.map((w) => w.name).sort(), ['Treino A', 'Treino B']);
      assert.equal((await studentList(student, personal)).data.length, 2);

      // Tira o A: o aluno deixa de ver, o B continua
      const swap = await putWorkouts(personal, id, [b.id]);
      assert.equal(swap.data.removed, 1);
      assert.deepEqual((await studentList(student, personal)).data.map((w) => w.name), ['Treino B']);
      assert.equal((await api('GET', `/api/workouts/${a.id}`, { token: personal.token })).data.students.length, 0);

      assert.equal((await putWorkouts(personal, id, [])).data.workouts.length, 0);
      assert.equal((await studentList(student, personal)).data.length, 0);
    });

    it('avisa o aluno só dos treinos ativos que entraram agora', async () => {
      const personal = await registerPersonal('Carlos Lima');
      const student = await registerStudent('Maria');
      await link(student, personal, { assign: false });
      const id = await studentIdOf(personal, student);
      const { workout: active } = await create(personal, { name: 'Ativo' });
      const { workout: archived } = await create(personal, { name: 'Arquivado' });
      await api('PATCH', `/api/workouts/${archived.id}/status`, { token: personal.token, body: { status: 'archived' } });

      await putWorkouts(personal, id, [active.id, archived.id]);
      const news = (await notificationsOf(student)).filter((n) => n.type === 'workout_created');
      assert.equal(news.length, 1);
      assert.match(news[0].body, /Ativo/);

      await putWorkouts(personal, id, [active.id, archived.id]);
      assert.equal((await notificationsOf(student)).filter((n) => n.type === 'workout_created').length, 1, 'repetir a mesma lista não avisa de novo');
    });

    it('recusa treino de outro personal (a lista inteira) e aluno que não é seu', async () => {
      const personal = await registerPersonal();
      const other = await registerPersonal();
      const mine = await registerStudent();
      const theirs = await registerStudent();
      await link(mine, personal, { assign: false });
      await link(theirs, other, { assign: false });
      const { workout } = await create(personal);
      const { workout: foreign } = await create(other);
      const id = await studentIdOf(personal, mine);

      assert.equal((await putWorkouts(personal, id, [workout.id, foreign.id])).status, 400);
      assert.equal((await putWorkouts(personal, id, [999999])).status, 400);
      assert.deepEqual((await studentWorkouts(personal, id)).data, [], 'é tudo ou nada');

      const theirId = await studentIdOf(other, theirs);
      assert.equal((await studentWorkouts(personal, theirId)).status, 404);
      assert.equal((await putWorkouts(personal, theirId, [workout.id])).status, 404);
    });

    it('não mexe nas atribuições de treinos de outros personals do mesmo aluno', async () => {
      const personal = await registerPersonal();
      const other = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      await link(student, other, { assign: false });
      const { workout: mine } = await create(personal, { name: 'Meu' });
      const { workout: theirs } = await create(other, { name: 'Do outro' });
      await assign(other, theirs, [student]);
      const id = await studentIdOf(personal, student);

      await putWorkouts(personal, id, [mine.id]);
      await putWorkouts(personal, id, []);
      assert.equal((await api('GET', `/api/workouts/${theirs.id}`, { token: other.token })).data.students.length, 1, 'o treino do outro personal continua atribuído');
    });

    it('valida o corpo e exige personal', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent();
      await link(student, personal, { assign: false });
      const id = await studentIdOf(personal, student);
      const send = (body, who = personal) => api('PUT', `/api/personal/students/${id}/workouts`, { token: who.token, body });

      assert.equal((await send({})).status, 400);
      assert.equal((await send({ workout_ids: 'x' })).status, 400);
      assert.equal((await send({ workout_ids: [1, 1] })).status, 400);
      assert.equal((await send({ workout_ids: [] }, student)).status, 401);
    });
  });

  describe('aviso de aluno novo ao personal', () => {
    it('leva à página do aluno e lembra de atribuir treino', async () => {
      const personal = await registerPersonal();
      const student = await registerStudent('Maria Souza');
      await link(student, personal, { assign: false });

      const note = (await notificationsOf(personal)).find((n) => n.type === 'student_linked');
      assert.ok(note);
      assert.match(note.body, /Atribua um treino/);
      assert.equal(note.link, `/alunos/${await studentIdOf(personal, student)}`);
    });
  });
});
