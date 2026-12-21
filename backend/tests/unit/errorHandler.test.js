const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../src/middleware/errorHandler');
const { ValidationError, NotFoundError } = require('../../src/utils/errors');

function handle(err) {
  const res = {
    statusCode: null,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.payload = body; return this; },
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    errorHandler(err, {}, res, () => {});
  } finally {
    console.error = originalError;
  }
  return res;
}

describe('tratador de erros', () => {
  const originalEnv = process.env.NODE_ENV;
  afterEach(() => { process.env.NODE_ENV = originalEnv; });

  it('erros da aplicação mantêm o status', () => {
    assert.equal(handle(new ValidationError('x')).statusCode, 400);
    assert.equal(handle(new NotFoundError('x')).statusCode, 404);
  });

  it('JSON malformado vira 400 (e não 500)', () => {
    const res = handle(Object.assign(new SyntaxError('Unexpected token'), { type: 'entity.parse.failed' }));
    assert.equal(res.statusCode, 400);
    assert.match(res.payload.error, /JSON/);
  });

  it('corpo grande demais vira 413', () => {
    const res = handle(Object.assign(new Error('request entity too large'), { type: 'entity.too.large' }));
    assert.equal(res.statusCode, 413);
  });

  it('erro desconhecido vira 500 genérico, sem vazar mensagem nem stack fora de desenvolvimento', () => {
    process.env.NODE_ENV = 'production';
    const res = handle(new Error('detalhe interno secreto: SELECT * FROM users'));
    assert.equal(res.statusCode, 500);
    assert.equal(res.payload.error, 'Erro interno do servidor');
    assert.equal(JSON.stringify(res.payload).includes('secreto'), false);
    assert.equal(res.payload.stack, undefined);
  });

  it('mensagens que contêm "deve" ou "invalid" não viram 400 por acaso', () => {
    assert.equal(handle(new Error('valor invalid interno')).statusCode, 500);
    assert.equal(handle(new Error('campo deve existir')).statusCode, 500);
  });
});
