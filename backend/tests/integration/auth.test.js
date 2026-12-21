const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerStudent, registerPersonal, uniqueEmail, PASSWORD } = require('../helpers');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

describe('autenticação', () => {
  before(startServer);
  after(stopServer);

  it('registra personal (com código de 6 caracteres) e aluno, e devolve tokens', async () => {
    const personal = await registerPersonal();
    assert.equal(personal.user.type, 'personal');
    assert.match(personal.personal.code, /^[A-Z0-9]{6}$/);
    assert.ok(personal.token && personal.refreshToken);

    const student = await registerStudent();
    assert.equal(student.user.type, 'student');
    assert.ok(student.student.id);
  });

  it('resposta de cadastro não expõe o hash da senha', async () => {
    const res = await api('POST', '/api/auth/register/student', { body: { email: uniqueEmail('hash'), password: PASSWORD, name: 'Ana' } });
    assert.equal(JSON.stringify(res.body).toLowerCase().includes('password'), false);
  });

  it('e-mail duplicado → 409', async () => {
    const student = await registerStudent();
    const res = await api('POST', '/api/auth/register/student', { body: { email: student.email, password: PASSWORD, name: 'Outro' } });
    assert.equal(res.status, 409);
  });

  it('cadastro inválido → 400 (e-mail, senha curta, nome curto, nome longo)', async () => {
    const cases = [
      { email: 'sem-arroba', password: PASSWORD, name: 'Ana' },
      { email: uniqueEmail('x'), password: '1234567', name: 'Ana' },
      { email: uniqueEmail('x'), password: PASSWORD, name: 'A' },
      { email: uniqueEmail('x'), password: PASSWORD, name: 'x'.repeat(256) },
      {},
    ];
    for (const body of cases) {
      const res = await api('POST', '/api/auth/register/student', { body });
      assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60));
    }
  });

  it('campos extras no cadastro são ignorados: não dá para virar personal nem escolher o código', async () => {
    const res = await api('POST', '/api/auth/register/student', {
      body: { email: uniqueEmail('mass'), password: PASSWORD, name: 'Mass', type: 'personal', role: 'admin', code: 'HACKED' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.type, 'student');

    const personal = await api('POST', '/api/auth/register/personal', {
      body: { email: uniqueEmail('mass'), password: PASSWORD, name: 'Mass', code: 'HACKED' },
    });
    assert.equal(personal.status, 201);
    assert.notEqual(personal.data.personal.code, 'HACKED');
  });

  it('login correto devolve tokens; senha errada e e-mail inexistente dão a mesma resposta 401', async () => {
    const student = await registerStudent();
    const ok = await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.accessToken);

    const wrongPassword = await api('POST', '/api/auth/login', { body: { email: student.email, password: 'errada-123' } });
    const unknownEmail = await api('POST', '/api/auth/login', { body: { email: uniqueEmail('naoexiste'), password: PASSWORD } });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.error, unknownEmail.body.error, 'não deve revelar se o e-mail existe');
  });

  it('login com entrada inválida → 400, nunca 500', async () => {
    const bodies = [
      { email: 'não-é-email', password: 'x' },
      { email: { $ne: null }, password: { $ne: null } },
      { email: ["a@b.com"], password: 'x' },
      {},
    ];
    for (const body of bodies) {
      const res = await api('POST', '/api/auth/login', { body });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  it('JSON malformado → 400; corpo grande demais → 413; JSON que não é objeto → 400', async () => {
    assert.equal((await api('POST', '/api/auth/login', { rawBody: '{"email": "a@b.com", ' })).status, 400);
    assert.equal((await api('POST', '/api/auth/login', { rawBody: '"só texto"' })).status, 400);
    const big = await api('POST', '/api/auth/login', { rawBody: JSON.stringify({ email: 'a@b.com', password: 'x'.repeat(300_000) }) });
    assert.equal(big.status, 413);
  });

  it('rota protegida exige token válido', async () => {
    assert.equal((await api('GET', '/api/users/profile')).status, 401);
    assert.equal((await api('GET', '/api/users/profile', { headers: { Authorization: 'Bearer' } })).status, 401);
    assert.equal((await api('GET', '/api/users/profile', { token: 'lixo.lixo.lixo' })).status, 401);
  });

  it('refresh devolve novos tokens que funcionam, com as mesmas permissões', async () => {
    const personal = await registerPersonal();
    const refreshed = await api('POST', '/api/auth/refresh', { body: { refreshToken: personal.refreshToken } });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.data.accessToken && refreshed.data.refreshToken);

    // O novo access token abre rotas do mesmo papel e continua recusando as do outro
    assert.equal((await api('GET', '/api/personals/my-code', { token: refreshed.data.accessToken })).status, 200);
    assert.equal((await api('GET', '/api/students/my-personals', { token: refreshed.data.accessToken })).status, 401);

    // E o novo refresh token também renova
    const again = await api('POST', '/api/auth/refresh', { body: { refreshToken: refreshed.data.refreshToken } });
    assert.equal(again.status, 200);
  });

  it('refresh de aluno mantém o studentId', async () => {
    const student = await registerStudent();
    const refreshed = await api('POST', '/api/auth/refresh', { body: { refreshToken: student.refreshToken } });
    assert.equal(refreshed.status, 200);
    assert.equal((await api('GET', '/api/students/my-personals', { token: refreshed.data.accessToken })).status, 200);
  });

  it('refresh recusa access token, token inválido e corpo sem token', async () => {
    const student = await registerStudent();
    assert.equal((await api('POST', '/api/auth/refresh', { body: { refreshToken: student.token } })).status, 401);
    assert.equal((await api('POST', '/api/auth/refresh', { body: { refreshToken: 'lixo' } })).status, 401);
    assert.equal((await api('POST', '/api/auth/refresh', { body: {} })).status, 400);
  });

  it('refresh token não serve como access token', async () => {
    const student = await registerStudent();
    assert.equal((await api('GET', '/api/users/profile', { token: student.refreshToken })).status, 401);
  });

  it('logout responde 200 (a sessão é encerrada no cliente; os tokens não são revogados no servidor)', async () => {
    const student = await registerStudent();
    assert.equal((await api('POST', '/api/auth/logout', { token: student.token })).status, 200);
    assert.equal((await api('POST', '/api/auth/logout')).status, 401);
  });

  it('JWT adulterado ou com alg=none é recusado', async () => {
    const personal = await registerPersonal();
    const [header, payload, signature] = personal.token.split('.');

    const forged = { ...JSON.parse(Buffer.from(payload, 'base64url')), type: 'student', studentId: 1 };
    const tampered = `${header}.${b64(forged)}.${signature}`;
    assert.equal((await api('GET', '/api/students/my-personals', { token: tampered })).status, 401);

    const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ userId: 1, type: 'personal', personalId: 1 })}.`;
    assert.equal((await api('GET', '/api/workouts', { token: none })).status, 401);
  });

  it('troca de senha: a antiga deixa de funcionar e a nova passa a valer', async () => {
    const student = await registerStudent();
    const change = await api('POST', '/api/auth/change-password', {
      token: student.token,
      body: { currentPassword: PASSWORD, newPassword: 'nova-senha-456', confirmPassword: 'nova-senha-456' },
    });
    assert.equal(change.status, 200);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } })).status, 401);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: 'nova-senha-456' } })).status, 200);
  });
});
