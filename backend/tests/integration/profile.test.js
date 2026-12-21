const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, PASSWORD } = require('../helpers');

describe('perfil e senha (/api/users)', () => {
  before(startServer);
  after(stopServer);

  it('exige autenticação', async () => {
    assert.equal((await api('GET', '/api/users/profile')).status, 401);
    assert.equal((await api('PUT', '/api/users/profile', { body: { name: 'X' } })).status, 401);
    assert.equal((await api('POST', '/api/users/change-password', { body: {} })).status, 401);
  });

  it('perfil do aluno: altura e peso começam vazios, editam e podem ser limpos', async () => {
    const student = await registerStudent('Aluno Perfil');
    const initial = await api('GET', '/api/users/profile', { token: student.token });
    assert.equal(initial.data.type, 'student');
    assert.equal(initial.data.height, null);
    assert.equal(initial.data.weight, null);
    assert.equal(JSON.stringify(initial.body).includes('password'), false);

    const edited = await api('PUT', '/api/users/profile', { token: student.token, body: { name: 'Novo Nome', height: 1.8, weight: 85.5 } });
    assert.equal(edited.data.name, 'Novo Nome');
    assert.equal(edited.data.height, 1.8);
    assert.equal(edited.data.weight, 85.5);

    const cleared = await api('PUT', '/api/users/profile', { token: student.token, body: { height: null, weight: null } });
    assert.equal(cleared.data.height, null);
    assert.equal(cleared.data.name, 'Novo Nome', 'nome preservado');
  });

  it('valida limites e rejeita corpo vazio', async () => {
    const student = await registerStudent();
    for (const body of [{ height: 3 }, { height: 0.5 }, { weight: 10 }, { weight: 500 }, { name: 'A' }, { name: '' }, {}, { height: 'alto' }]) {
      assert.equal((await api('PUT', '/api/users/profile', { token: student.token, body })).status, 400, JSON.stringify(body));
    }
  });

  it('campos fora do schema (tipo, e-mail) não alteram a conta', async () => {
    const student = await registerStudent();
    const res = await api('PUT', '/api/users/profile', { token: student.token, body: { name: 'Mesmo Nome', type: 'personal', email: 'outro@x.com' } });
    assert.equal(res.data.type, 'student');
    assert.equal(res.data.email, student.email);
  });

  it('perfil do personal tem código e especialidade; altura é ignorada', async () => {
    const personal = await registerPersonal();
    const profile = await api('GET', '/api/users/profile', { token: personal.token });
    assert.match(profile.data.code, /^[A-Z0-9]{6}$/);
    assert.equal(profile.data.specialty, 'Musculação');

    const edited = await api('PUT', '/api/users/profile', { token: personal.token, body: { specialty: 'Funcional' } });
    assert.equal(edited.data.specialty, 'Funcional');
    const ignored = await api('PUT', '/api/users/profile', { token: personal.token, body: { height: 1.8 } });
    assert.equal(ignored.status, 200);
    assert.equal('height' in ignored.data, false);
  });

  it('troca de senha: erros de validação e senha atual errada dão 400 (não 401)', async () => {
    const student = await registerStudent();
    const base = { currentPassword: PASSWORD, newPassword: 'nova-senha-456', confirmPassword: 'nova-senha-456' };
    const change = (body) => api('POST', '/api/users/change-password', { token: student.token, body });

    assert.equal((await change({ ...base, currentPassword: 'errada-123' })).status, 400);
    assert.equal((await change({ ...base, confirmPassword: 'diferente-789' })).status, 400);
    assert.equal((await change({ ...base, newPassword: PASSWORD, confirmPassword: PASSWORD })).status, 400);
    assert.equal((await change({ ...base, newPassword: 'curta', confirmPassword: 'curta' })).status, 400);

    assert.equal((await change(base)).status, 200);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } })).status, 401);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: 'nova-senha-456' } })).status, 200);
  });
});
