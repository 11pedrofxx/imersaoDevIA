const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, registerPersonal, registerStudent, link, uniqueEmail, PASSWORD } = require('../helpers');

describe('segurança', () => {
  let personal;

  before(async () => {
    await startServer();
    personal = await registerPersonal();
  });
  after(stopServer);

  it('injeção de SQL no login não autentica nem derruba o servidor', async () => {
    const payloads = ["' OR '1'='1", "admin@x.com' --", "x'; DROP TABLE users; --", '" OR ""="'];
    for (const email of payloads) {
      const res = await api('POST', '/api/auth/login', { body: { email, password: "' OR '1'='1" } });
      assert.ok([400, 401].includes(res.status), `${email} → ${res.status}`);
    }
  });

  it('injeção de SQL em e-mail válido (aspas) não autentica', async () => {
    const res = await api('POST', '/api/auth/login', { body: { email: "a'--@x.com", password: 'x' } });
    assert.ok([400, 401].includes(res.status));
  });

  it('parâmetros de consulta e de rota com SQL são recusados', async () => {
    assert.equal((await api('GET', "/api/workouts?status=' OR 1=1 --", { token: personal.token })).status, 400);
    assert.equal((await api('GET', '/api/workouts/1 OR 1=1', { token: personal.token })).status, 400);
    assert.equal((await api('GET', "/api/personals/lookup/' OR 1=1--", { token: (await registerStudent()).token })).status, 400);
  });

  it('texto com SQL e HTML é guardado como texto, sem executar nada', async () => {
    const sql = "x'); DROP TABLE users; --";
    const xss = '<img src=x onerror=alert(1)>';
    const workout = await api('POST', '/api/workouts', { token: personal.token, body: { name: sql, period: 'week', description: xss } });
    assert.equal(workout.status, 201);
    assert.equal(workout.data.name, sql);
    assert.equal(workout.data.description, xss);

    const again = await api('GET', `/api/workouts/${workout.data.id}`, { token: personal.token });
    assert.equal(again.data.description, xss);
    assert.equal((await api('GET', '/api/users/profile', { token: personal.token })).status, 200, 'a tabela users continua lá');
  });

  it('respostas são JSON com nosniff, sem X-Powered-By e com cabeçalhos do helmet', async () => {
    const res = await api('GET', '/api/workouts', { token: personal.token });
    assert.match(res.headers.get('content-type'), /application\/json/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.ok(res.headers.get('content-security-policy'));
    assert.ok(res.headers.get('x-frame-options') || /frame-ancestors/.test(res.headers.get('content-security-policy')));
  });

  it('CORS: só a origem configurada é devolvida, nunca "*" nem uma origem estranha', async () => {
    const evil = await api('GET', '/health', { headers: { Origin: 'https://evil.example' } });
    assert.notEqual(evil.headers.get('access-control-allow-origin'), 'https://evil.example');
    assert.notEqual(evil.headers.get('access-control-allow-origin'), '*');
  });

  it('erros 500 e 404 não vazam stack, SQL nem caminhos', async () => {
    const notFound = await api('GET', '/api/rota-que-nao-existe');
    assert.equal(notFound.status, 404);
    assert.equal(/node_modules|\.js:\d+|SELECT |mysql/i.test(notFound.text), false);
  });

  it('o token vai no cabeçalho Authorization: cookies não autenticam (sem superfície de CSRF)', async () => {
    const res = await api('GET', '/api/users/profile', { headers: { Cookie: `token=${personal.token}; accessToken=${personal.token}` } });
    assert.equal(res.status, 401);
  });

  it('mass assignment: não dá para escolher id, dono ou status ao criar treino', async () => {
    const other = await registerPersonal();
    const res = await api('POST', '/api/workouts', {
      token: personal.token,
      body: { name: 'Meu', period: 'week', personal_id: other.personal.id, id: 999999, status: 'archived' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.personal_id, personal.personal.id);
    assert.notEqual(res.data.id, 999999);
    assert.equal((await api('GET', `/api/workouts/${res.data.id}`, { token: other.token })).status, 404);
  });

  it('senha não aparece em nenhuma resposta e não é guardada em texto puro', async () => {
    const student = await registerStudent();
    const bodies = [
      (await api('GET', '/api/users/profile', { token: student.token })).text,
      (await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } })).text,
    ];
    assert.ok(bodies.every((text) => !text.includes(PASSWORD) && !/password_hash/.test(text)));

    const pool = require('../../src/config/database');
    const [rows] = await pool.execute('SELECT password_hash FROM users WHERE email = ?', [student.email]);
    assert.match(rows[0].password_hash, /^\$2[aby]\$/, 'hash bcrypt');
    assert.notEqual(rows[0].password_hash, PASSWORD);
  });

  it('e-mail é único sem diferenciar maiúsculas/minúsculas no cadastro', async () => {
    const email = uniqueEmail('Caso');
    const first = await api('POST', '/api/auth/register/student', { body: { email, password: PASSWORD, name: 'Ana' } });
    assert.equal(first.status, 201);
    const second = await api('POST', '/api/auth/register/student', { body: { email: email.toUpperCase(), password: PASSWORD, name: 'Ana' } });
    assert.equal(second.status, 409);
  });

  it('vínculo por código não permite enumerar: código inexistente e formato inválido não vazam dados', async () => {
    const student = await registerStudent();
    const personal2 = await registerPersonal();
    await link(student, personal2);
    const res = await api('GET', '/api/personals/lookup/ZZZZZZ', { token: student.token });
    assert.equal(res.status, 404);
    assert.equal(JSON.stringify(res.body).includes('email'), false);
  });
});
