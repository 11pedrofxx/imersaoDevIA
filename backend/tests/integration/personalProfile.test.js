const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent } = require('../helpers');

describe('perfil do personal', () => {
  before(startServer);
  after(stopServer);

  it('devolve nome, e-mail, especialidade e código do personal', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const res = await api('GET', '/api/users/profile', { token: personal.token });
    assert.equal(res.status, 200);
    assert.equal(res.data.type, 'personal');
    assert.equal(res.data.name, 'Carlos Lima');
    assert.equal(res.data.email, personal.email);
    assert.equal(res.data.specialty, 'Musculação');
    assert.match(res.data.code, /^[A-Z0-9]{6}$/);
    assert.equal(res.data.height, undefined, 'sem campos de aluno');
  });

  it('atualiza nome e especialidade; especialidade vazia vira null', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const up = await api('PUT', '/api/users/profile', { token: personal.token, body: { name: 'Carlos Lima Jr.', specialty: 'Hipertrofia' } });
    assert.equal(up.status, 200);
    assert.equal(up.data.name, 'Carlos Lima Jr.');
    assert.equal(up.data.specialty, 'Hipertrofia');

    const cleared = await api('PUT', '/api/users/profile', { token: personal.token, body: { specialty: '' } });
    assert.equal(cleared.data.specialty, null);
  });

  it('valida nome curto e especialidade longa', async () => {
    const personal = await registerPersonal('Carlos Lima');
    assert.equal((await api('PUT', '/api/users/profile', { token: personal.token, body: { name: 'A' } })).status, 400);
    assert.equal((await api('PUT', '/api/users/profile', { token: personal.token, body: { specialty: 'x'.repeat(256) } })).status, 400);
  });

  it('campos de aluno são ignorados para o personal', async () => {
    const personal = await registerPersonal('Carlos Lima');
    const res = await api('PUT', '/api/users/profile', { token: personal.token, body: { height: 1.8, weight: 80, specialty: 'Força' } });
    assert.equal(res.status, 200);
    assert.equal(res.data.specialty, 'Força');
    assert.equal(res.data.height, undefined);
  });

  it('a especialidade de um personal não aparece para outro', async () => {
    const a = await registerPersonal('Personal A');
    const b = await registerPersonal('Personal B');
    await api('PUT', '/api/users/profile', { token: a.token, body: { specialty: 'Só do A' } });
    assert.equal((await api('GET', '/api/users/profile', { token: b.token })).data.specialty, 'Musculação');
  });

  it('aluno continua com os dados de aluno', async () => {
    const student = await registerStudent('Aluno');
    const res = await api('GET', '/api/users/profile', { token: student.token });
    assert.equal(res.data.type, 'student');
    assert.equal(res.data.specialty, undefined);
  });
});
