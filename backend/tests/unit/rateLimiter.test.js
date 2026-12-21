const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../../src/middleware/rateLimiter');
const { TooManyRequestsError } = require('../../src/utils/errors');

/** Executa o middleware e devolve { error, headers } do que ele fez. */
function run(limiter, req) {
  const headers = {};
  const res = { set: (name, value) => { headers[name] = value; } };
  let error;
  limiter(req, res, (err) => { error = err; });
  return { error, headers };
}

describe('limitador de tentativas', () => {
  const make = (overrides = {}) => createRateLimiter({ max: 3, windowMs: 60_000, keyFn: (req) => req.key, ...overrides });

  it('permite até o máximo e bloqueia a próxima com 429 e Retry-After', () => {
    const limiter = make();
    for (let i = 0; i < 3; i++) assert.equal(run(limiter, { key: 'a' }).error, undefined);

    const { error, headers } = run(limiter, { key: 'a' });
    assert.ok(error instanceof TooManyRequestsError);
    assert.equal(error.statusCode, 429);
    assert.ok(Number(headers['Retry-After']) > 0 && Number(headers['Retry-After']) <= 60);
  });

  it('chaves diferentes têm contagens independentes', () => {
    const limiter = make({ max: 1 });
    assert.equal(run(limiter, { key: 'a' }).error, undefined);
    assert.ok(run(limiter, { key: 'a' }).error);
    assert.equal(run(limiter, { key: 'b' }).error, undefined);
  });

  it('a janela expira e libera de novo', async () => {
    const limiter = make({ max: 1, windowMs: 40 });
    assert.equal(run(limiter, { key: 'a' }).error, undefined);
    assert.ok(run(limiter, { key: 'a' }).error);
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(run(limiter, { key: 'a' }).error, undefined);
  });

  it('max 0 desliga o limite', () => {
    const limiter = make({ max: 0 });
    for (let i = 0; i < 50; i++) assert.equal(run(limiter, { key: 'a' }).error, undefined);
  });

  it('usa a mensagem informada', () => {
    const limiter = make({ max: 1, message: 'devagar' });
    run(limiter, { key: 'a' });
    assert.equal(run(limiter, { key: 'a' }).error.message, 'devagar');
  });
});
