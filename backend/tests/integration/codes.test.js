const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, uniqueEmail } = require('../helpers');

const myCode = (personal) => api('GET', '/api/personals/my-code', { token: personal.token });
const join = (student, code) => api('POST', '/api/personals/link-student', { token: student.token, body: { code } });

describe('códigos do personal', () => {
  before(startServer);
  after(stopServer);

  it('começa com um código ativo, sem alunos', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const { data } = await myCode(personal);
    assert.match(data.code, /^[A-Z0-9]{6}$/);
    assert.equal(data.history.length, 1);
    assert.deepEqual({ code: data.history[0].code, active: data.history[0].is_active, n: data.history[0].students_count }, { code: data.code, active: true, n: 0 });
    assert.equal(data.students_total, 0);
    assert.equal(data.students_imported, 0);
  });

  it('conta os alunos por código, antes e depois de gerar um novo', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const first = (await myCode(personal)).data.code;
    for (let i = 0; i < 3; i++) assert.equal((await join(await registerStudent(`Aluno ${i}`), first)).status, 201);

    const generated = await api('POST', '/api/personals/generate-code', { token: personal.token });
    assert.equal(generated.status, 201);
    const second = generated.data.code;
    assert.notEqual(second, first);
    assert.equal((await join(await registerStudent('Novo'), second)).status, 201);

    const { data } = await myCode(personal);
    assert.equal(data.code, second);
    assert.equal(data.students_total, 4);
    const byCode = Object.fromEntries(data.history.map((h) => [h.code, h]));
    assert.equal(byCode[first].students_count, 3);
    assert.equal(byCode[first].is_active, false);
    assert.equal(byCode[second].students_count, 1);
    assert.equal(byCode[second].is_active, true);
    assert.equal(data.history.filter((h) => h.is_active).length, 1, 'só um ativo');
    assert.equal(data.history[0].code, second, 'mais recente primeiro');
  });

  it('código antigo não aceita novos alunos, mas quem já entrou continua vinculado', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const first = (await myCode(personal)).data.code;
    const early = await registerStudent('Chegou Antes');
    await join(early, first);
    await api('POST', '/api/personals/generate-code', { token: personal.token });

    assert.equal((await join(await registerStudent('Tarde'), first)).status, 404);
    const students = (await api('GET', '/api/personals/my-students', { token: personal.token })).data;
    assert.equal(students.length, 1);
    assert.equal(students[0].code_used, first);
  });

  it('alunos importados por CSV aparecem à parte, sem inflar nenhum código', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const code = (await myCode(personal)).data.code;
    await join(await registerStudent('Por Código'), code);
    await api('POST', '/api/personal/students/import', { token: personal.token, body: { csv: `nome,email\nImportada,${uniqueEmail('imp')}` } });

    const { data } = await myCode(personal);
    assert.equal(data.students_total, 2);
    assert.equal(data.students_imported, 1);
    assert.equal(data.history.find((h) => h.code === code).students_count, 1);
  });

  it('aluno removido deixa de contar', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const code = (await myCode(personal)).data.code;
    const student = await registerStudent('Sai Depois');
    await join(student, code);
    await api('DELETE', `/api/personals/remove-student/${student.student.id}`, { token: personal.token });
    const { data } = await myCode(personal);
    assert.equal(data.students_total, 0);
    assert.equal(data.history[0].students_count, 0);
  });

  it('contagens de um personal não vazam para outro', async () => {
    const a = await registerPersonal('Personal A');
    const b = await registerPersonal('Personal B');
    await join(await registerStudent('Do A'), (await myCode(a)).data.code);
    assert.equal((await myCode(b)).data.students_total, 0);
    assert.equal((await myCode(b)).data.history.length, 1);
  });

  it('só o personal vê os códigos', async () => {
    const student = await registerStudent('Aluno');
    assert.equal((await api('GET', '/api/personals/my-code')).status, 401);
    assert.equal((await api('GET', '/api/personals/my-code', { token: student.token })).status, 401);
    assert.equal((await api('POST', '/api/personals/generate-code', { token: student.token })).status, 401);
  });
});
