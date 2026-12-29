const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { listMigrations } = require('../../src/utils/migrator');

const DATABASE = path.resolve(__dirname, '../../../database');

describe('arquivos de migração', () => {
  it('têm nome NNN_descricao.sql, sem número repetido nem pulado', () => {
    const numbers = listMigrations(path.join(DATABASE, 'migrations')).map((item) => item.number);
    assert.deepEqual(numbers, numbers.map((_, index) => index + 1));
  });

  it('o schema.sql não escolhe o banco (o nome vem de fora, ex.: DB_NAME em produção)', () => {
    const schema = fs.readFileSync(path.join(DATABASE, 'schema.sql'), 'utf8');
    assert.doesNotMatch(schema, /^\s*(USE\s|CREATE\s+DATABASE|DROP\s+DATABASE)/im);
  });

  it('estão todos registrados no schema.sql (senão uma instalação nova rodaria a migração de novo)', () => {
    const schema = fs.readFileSync(path.join(DATABASE, 'schema.sql'), 'utf8');
    const recorded = schema.slice(schema.indexOf('INSERT INTO schema_migrations'));

    for (const { name } of listMigrations(path.join(DATABASE, 'migrations'))) {
      assert.ok(recorded.includes(`'${name}'`), `${name} não está no INSERT INTO schema_migrations do schema.sql`);
    }
  });
});
