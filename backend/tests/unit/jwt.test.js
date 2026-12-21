const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const backendDir = path.join(__dirname, '..', '..');

function load(env) {
  return spawnSync(process.execPath, ['-e', "require('./src/utils/jwt'); console.log('carregou')"], {
    cwd: backendDir,
    env: { PATH: process.env.PATH, ...env },
    encoding: 'utf8',
  });
}

describe('segredos JWT', () => {
  it('em produção, recusa subir sem JWT_SECRET e JWT_REFRESH_SECRET', () => {
    const result = load({ NODE_ENV: 'production' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /obrigatório em produção/);
  });

  it('em produção, recusa subir só com um dos segredos', () => {
    assert.notEqual(load({ NODE_ENV: 'production', JWT_SECRET: 'a' }).status, 0);
    assert.notEqual(load({ NODE_ENV: 'production', JWT_REFRESH_SECRET: 'b' }).status, 0);
  });

  it('em produção, sobe com os dois segredos', () => {
    const result = load({ NODE_ENV: 'production', JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b' });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /carregou/);
  });

  it('em desenvolvimento, usa o padrão sem segredos', () => {
    assert.equal(load({ NODE_ENV: 'development' }).status, 0);
  });
});
