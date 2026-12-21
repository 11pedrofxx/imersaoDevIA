const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent } = require('../helpers');

describe('vínculo aluno ↔ personal', () => {
  before(startServer);
  after(stopServer);

  it('consulta o personal pelo código e vincula; vínculo duplicado → 409', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const student = await registerStudent();
    const code = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;

    const lookup = await api('GET', `/api/personals/lookup/${code}`, { token: student.token });
    assert.equal(lookup.status, 200);
    assert.equal(lookup.data.name, 'Carlos Lima');

    const linked = await api('POST', '/api/personals/link-student', { token: student.token, body: { code } });
    assert.equal(linked.status, 201);
    assert.equal((await api('POST', '/api/personals/link-student', { token: student.token, body: { code } })).status, 409);

    const mine = await api('GET', '/api/students/my-personals', { token: student.token });
    assert.equal(mine.data.length, 1);
    assert.equal(mine.data[0].name, 'Carlos Lima');

    const students = await api('GET', '/api/personals/my-students', { token: personal.token });
    assert.ok(students.data.some((s) => s.student_id === student.student.id));
  });

  it('o código aceita minúsculas e recusa formato inválido e código inexistente', async () => {
    const personal = await registerPersonal();
    const student = await registerStudent();
    const code = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;

    assert.equal((await api('POST', '/api/personals/link-student', { token: student.token, body: { code: 'abc' } })).status, 400);
    assert.equal((await api('POST', '/api/personals/link-student', { token: student.token, body: { code: 'ZZZZZZ' } })).status, 404);
    assert.equal((await api('POST', '/api/personals/link-student', { token: student.token, body: { code: code.toLowerCase() } })).status, 201);
  });

  it('gerar novo código invalida o antigo para novos vínculos, mas mantém os alunos já vinculados', async () => {
    const personal = await registerPersonal();
    const early = await registerStudent();
    const late = await registerStudent();
    const oldCode = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;
    await api('POST', '/api/personals/link-student', { token: early.token, body: { code: oldCode } });

    const regenerated = await api('POST', '/api/personals/generate-code', { token: personal.token });
    assert.equal(regenerated.status, 201);
    const newCode = regenerated.data.code;
    assert.notEqual(newCode, oldCode);

    assert.equal((await api('POST', '/api/personals/link-student', { token: late.token, body: { code: oldCode } })).status, 404);
    assert.equal((await api('POST', '/api/personals/link-student', { token: late.token, body: { code: newCode } })).status, 201);
    assert.equal((await api('GET', '/api/students/my-personals', { token: early.token })).data.length, 1);
  });

  it('aluno se desvincula e personal remove aluno', async () => {
    const personal = await registerPersonal();
    const a = await registerStudent();
    const b = await registerStudent();
    const code = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;
    await api('POST', '/api/personals/link-student', { token: a.token, body: { code } });
    await api('POST', '/api/personals/link-student', { token: b.token, body: { code } });

    assert.equal((await api('POST', `/api/personals/unlink-student/${personal.personal.id}`, { token: a.token })).status, 200);
    assert.equal((await api('GET', '/api/students/my-personals', { token: a.token })).data.length, 0);

    assert.equal((await api('DELETE', `/api/personals/remove-student/${b.student.id}`, { token: personal.token })).status, 200);
    assert.equal((await api('GET', '/api/students/my-personals', { token: b.token })).data.length, 0);
  });
});
