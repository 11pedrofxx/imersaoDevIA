/**
 * Executor das migrações de `database/migrations/NNN_*.sql`.
 * O que já foi aplicado fica na tabela `schema_migrations`; cada arquivo roda uma única vez, em ordem.
 * Recebe uma conexão mysql2 aberta com `multipleStatements: true`.
 */
const fs = require('fs');
const path = require('path');

const FILE_PATTERN = /^(\d{3})_[\w-]+\.sql$/;
const LOCK_NAME = 'academia_migrations';

/** Arquivos de migração da pasta, em ordem de número. */
function listMigrations(dir) {
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.sql')).sort();
  const numbers = new Set();

  return files.map((name) => {
    const match = name.match(FILE_PATTERN);
    if (!match) throw new Error(`Nome de migração inválido: ${name} (use NNN_descricao.sql)`);

    const number = Number(match[1]);
    if (numbers.has(number)) throw new Error(`Duas migrações com o número ${match[1]}`);
    numbers.add(number);

    return { name, number, file: path.join(dir, name) };
  });
}

async function tableExists(connection, table) {
  const [rows] = await connection.query(
    'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?',
    [table]
  );
  return Number(rows[0].total) > 0;
}

async function ensureControlTable(connection) {
  await connection.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name VARCHAR(255) NOT NULL PRIMARY KEY,
       applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
}

async function appliedNames(connection) {
  if (!(await tableExists(connection, 'schema_migrations'))) return new Set();
  const [rows] = await connection.query('SELECT name FROM schema_migrations');
  return new Set(rows.map((row) => row.name));
}

/** Garante que só um processo mexe no schema por vez (dois deploys ou duas réplicas). */
async function withLock(connection, fn) {
  const [[{ locked }]] = await connection.query('SELECT GET_LOCK(?, 60) AS locked', [LOCK_NAME]);
  if (Number(locked) !== 1) throw new Error('Outra migração está em andamento; tente de novo');

  try {
    return await fn();
  } finally {
    await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
  }
}

async function assertHasSchema(connection) {
  if (!(await tableExists(connection, 'users'))) {
    throw new Error('Banco sem as tabelas do app. Carregue database/schema.sql primeiro (ele já vem atualizado).');
  }
}

/** Situação de cada migração: aplicada ou pendente. */
async function status(connection, dir) {
  const applied = await appliedNames(connection);
  return listMigrations(dir).map((item) => ({ name: item.name, applied: applied.has(item.name) }));
}

/**
 * Registra como já aplicadas, SEM executar, as migrações até o número informado.
 * Para bancos criados antes do controle existir.
 */
async function baseline(connection, dir, upTo) {
  const migrations = listMigrations(dir);
  if (!Number.isInteger(upTo) || upTo < 0 || (upTo > 0 && !migrations.some((item) => item.number === upTo))) {
    throw new Error('Informe o número da última migração que este banco já tem (0 = nenhuma)');
  }

  return withLock(connection, async () => {
    await assertHasSchema(connection);
    await ensureControlTable(connection);
    if ((await appliedNames(connection)).size > 0) {
      throw new Error('Este banco já tem migrações registradas; o baseline só vale para o primeiro registro');
    }

    const marked = migrations.filter((item) => item.number <= upTo);
    for (const item of marked) {
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [item.name]);
    }

    // Sem nenhuma marcada, um registro-sentinela lembra que o banco já passou pelo baseline
    if (marked.length === 0) await connection.query("INSERT INTO schema_migrations (name) VALUES ('000_baseline')");

    return marked.map((item) => item.name);
  });
}

/** Aplica as migrações pendentes, em ordem. Para na primeira que falhar (ela não é registrada). */
async function migrate(connection, dir, log = () => {}) {
  const migrations = listMigrations(dir);

  return withLock(connection, async () => {
    await assertHasSchema(connection);
    const applied = await appliedNames(connection);

    // Sem registro não dá para saber o que o banco já tem, e rodar de novo pode estragar dados
    if (applied.size === 0) {
      throw new Error(
        'Este banco não tem registro de migrações. Informe o que ele já tem com "npm run migrate -- baseline N" ' +
          '(N = número da última migração aplicada à mão; 0 = nenhuma) e rode de novo.'
      );
    }

    const done = [];
    for (const item of migrations.filter((migration) => !applied.has(migration.name))) {
      log(`Aplicando ${item.name}...`);
      try {
        await connection.query(fs.readFileSync(item.file, 'utf8'));
      } catch (error) {
        throw new Error(
          `Falha em ${item.name}: ${error.message}. Ela não foi registrada, mas o MySQL não desfaz mudanças ` +
            'de estrutura: confira o que chegou a ser aplicado antes de rodar de novo.'
        );
      }
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [item.name]);
      done.push(item.name);
    }

    return done;
  });
}

module.exports = { listMigrations, status, baseline, migrate };
