// Roda em processo próprio (node --test isola cada arquivo): os limites precisam estar no ambiente
// antes de a aplicação ser carregada.
process.env.LOGIN_RATE_LIMIT_MAX = '3';
process.env.LOGIN_IP_RATE_LIMIT_MAX = '8';
process.env.REGISTER_RATE_LIMIT_MAX = '4';
process.env.FORGOT_RATE_LIMIT_MAX = '2';
process.env.RESET_RATE_LIMIT_MAX = '3';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, stopServer, api, uniqueEmail, PASSWORD } = require('../helpers');

describe('limite de tentativas (força bruta)', () => {
  before(startServer);
  after(stopServer);

  it('login: após 3 tentativas para o mesmo e-mail, bloqueia com 429 e Retry-After', async () => {
    const email = uniqueEmail('brute');
    const statuses = [];
    let last;
    for (let i = 0; i < 5; i++) {
      last = await api('POST', '/api/auth/login', { body: { email, password: `errada-${i}-123` } });
      statuses.push(last.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 429, 429]);
    assert.ok(Number(last.headers.get('retry-after')) > 0);
    assert.match(last.body.error, /tentativas/i);
  });

  it('o bloqueio de um e-mail não afeta outro e-mail', async () => {
    const res = await api('POST', '/api/auth/login', { body: { email: uniqueEmail('outro'), password: 'errada-123' } });
    assert.equal(res.status, 401);
  });

  it('cadastro: após 4 cadastros a partir do mesmo IP, bloqueia com 429', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const res = await api('POST', '/api/auth/register/student', { body: { email: uniqueEmail('reg'), password: PASSWORD, name: 'Ana' } });
      statuses.push(res.status);
    }
    assert.ok(statuses.slice(0, 4).every((s) => s === 201), statuses.join(','));
    assert.ok(statuses.slice(4).every((s) => s === 429), statuses.join(','));
  });

  it('recuperação de senha: após 2 pedidos para o mesmo e-mail, bloqueia com 429', async () => {
    const email = uniqueEmail('forgot');
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await api('POST', '/api/auth/forgot-password', { body: { email } })).status);
    assert.deepEqual(statuses, [200, 200, 429, 429]);

    const other = await api('POST', '/api/auth/forgot-password', { body: { email: uniqueEmail('forgot2') } });
    assert.equal(other.status, 200, 'outro e-mail não é afetado');
  });

  it('redefinição: após 3 tentativas com token errado, bloqueia com 429 (impede adivinhar tokens)', async () => {
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await api('POST', '/api/auth/reset-password', { body: { token: 'a'.repeat(64), newPassword: 'senha-nova-123', confirmPassword: 'senha-nova-123' } })).status);
    }
    assert.deepEqual(statuses, [400, 400, 400, 429, 429]);
  });

  it('rotas fora da autenticação não são limitadas', async () => {
    for (let i = 0; i < 12; i++) assert.equal((await api('GET', '/health')).status, 200);
  });
});
