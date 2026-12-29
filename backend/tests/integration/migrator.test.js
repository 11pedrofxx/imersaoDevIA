const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
require('dotenv').config();
const mysql = require('mysql2/promise');
const migrator = require('../../src/utils/migrator');

const DATABASE_DIR = path.resolve(__dirname, '../../../database');
const MIGRATIONS = path.join(DATABASE_DIR, 'migrations');
const ADMIN_PASSWORD = process.env.TEST_DB_ADMIN_PASSWORD;
const PREFIX = `migrate_test_${process.pid}`;

// Criar bancos temporários exige um usuário administrador (o app_user não pode)
const skip = ADMIN_PASSWORD ? false : 'defina TEST_DB_ADMIN_PASSWORD para testar as migrações em bancos temporários';

/** SQL de um schema sem o CREATE DATABASE / USE, para carregar em outro banco. */
const readSchema = (file) =>
  fs.readFileSync(file, 'utf8').replace(/^CREATE DATABASE[^;]*;/m, '').replace(/^USE [^;]*;/m, '');

describe('executor de migrações', { skip }, () => {
  const created = [];
  const connections = [];
  let admin;

  const connect = (database) =>
    mysql.createConnection({
      host: process.env.DATABASE_HOST || 'localhost',
      port: process.env.DATABASE_PORT || 3306,
      user: process.env.TEST_DB_ADMIN_USER || 'root',
      password: ADMIN_PASSWORD,
      database,
      multipleStatements: true,
      allowPublicKeyRetrieval: true,
    });

  const newDatabase = async (suffix, sql) => {
    const name = `${PREFIX}_${suffix}`;
    await admin.query(`CREATE DATABASE ${name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    created.push(name);
    const connection = await connect(name);
    // fechadas no after(): se um teste falhar no meio, o processo ainda encerra e fica vermelho
    connections.push(connection);
    if (sql) await connection.query(sql);
    return connection;
  };

  /** Estrutura do banco: colunas, índices, chaves estrangeiras e CHECKs. */
  const structure = async (connection) => {
    const run = async (sql) => (await connection.query(sql))[0].map((row) => Object.values(row).join(' | '));
    return {
      columns: await run(`SELECT table_name, ordinal_position, column_name, column_type, is_nullable, column_default, extra
                            FROM information_schema.columns WHERE table_schema = DATABASE() ORDER BY table_name, ordinal_position`),
      indexes: await run(`SELECT table_name, index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS cols
                            FROM information_schema.statistics WHERE table_schema = DATABASE()
                           GROUP BY table_name, index_name, non_unique ORDER BY table_name, index_name`),
      foreignKeys: await run(`SELECT table_name, constraint_name, referenced_table_name, delete_rule, update_rule
                                FROM information_schema.referential_constraints WHERE constraint_schema = DATABASE()
                               ORDER BY table_name, constraint_name`),
      checks: (await run(`SELECT constraint_name, check_clause FROM information_schema.check_constraints
                           WHERE constraint_schema = DATABASE() ORDER BY constraint_name`))
        // o conjunto de caracteres do literal depende do cliente que carregou o SQL, não do schema
        .map((line) => line.replace(/_(utf8mb4|latin1|utf8mb3)/g, '')),
    };
  };

  before(async () => {
    admin = await connect();
  });

  after(async () => {
    await Promise.all(connections.map((connection) => connection.end()));
    for (const name of created) await admin.query(`DROP DATABASE IF EXISTS ${name}`);
    await admin.end();
  });

  it('leva um banco antigo, com dados, ao mesmo schema de uma instalação nova', async () => {
    const old = await newDatabase('old', readSchema(path.join(__dirname, '../fixtures/schema_antes_das_migracoes.sql')));
    const fresh = await newDatabase('fresh', readSchema(path.join(DATABASE_DIR, 'schema.sql')));

    await old.query(`
      INSERT INTO users (id, email, password_hash, name, type) VALUES (1, 'p@x.com', 'h', 'P', 'personal'), (2, 's@x.com', 'h', 'S', 'student');
      INSERT INTO personals (id, user_id, code) VALUES (1, 1, 'ABC123');
      INSERT INTO students (id, user_id) VALUES (1, 2);
      INSERT INTO personal_student (personal_id, student_id, code_used) VALUES (1, 1, 'ABC123');
      INSERT INTO workouts (id, personal_id, name, period) VALUES (1, 1, 'Antigo', 'week');
      INSERT INTO exercises (workout_id, name, min_series, min_reps, \`order\`) VALUES (1, 'Supino', 3, 10, 1);
    `);

    await migrator.baseline(old, MIGRATIONS, 0);
    const done = await migrator.migrate(old, MIGRATIONS);
    assert.equal(done.length, migrator.listMigrations(MIGRATIONS).length);
    assert.deepEqual(await structure(old), await structure(fresh));

    const [[exercise]] = await old.query('SELECT name, type, min_series FROM exercises');
    assert.deepEqual(exercise, { name: 'Supino', type: 'strength', min_series: 3 });
    const [assigned] = await old.query('SELECT workout_id, student_id FROM workout_students');
    assert.deepEqual(assigned, [{ workout_id: 1, student_id: 1 }], 'quem via o treino continua vendo');

    // Rodar de novo não repete nada: uma atribuição retirada pelo personal continua retirada
    await old.query('DELETE FROM workout_students');
    assert.deepEqual(await migrator.migrate(old, MIGRATIONS), []);
    const [[{ total }]] = await old.query('SELECT COUNT(*) AS total FROM workout_students');
    assert.equal(Number(total), 0);

    assert.deepEqual(await migrator.migrate(fresh, MIGRATIONS), [], 'instalação nova já nasce em dia');
    assert.ok((await migrator.status(fresh, MIGRATIONS)).every((item) => item.applied));
  });

  it('se recusa a rodar sem registro (não adivinha o que o banco já tem) ou sem as tabelas do app', async () => {
    const legacy = await newDatabase('legacy', 'CREATE TABLE users (id INT PRIMARY KEY)');
    await assert.rejects(migrator.migrate(legacy, MIGRATIONS), /baseline/);
    await assert.rejects(migrator.baseline(legacy, MIGRATIONS, 99), /número/);
    await assert.rejects(migrator.baseline(legacy, MIGRATIONS, NaN), /número/);
    assert.equal((await migrator.baseline(legacy, MIGRATIONS, 3)).length, 3);
    await assert.rejects(migrator.baseline(legacy, MIGRATIONS, 3), /já tem migrações registradas/);
    assert.deepEqual(
      (await migrator.status(legacy, MIGRATIONS)).map((item) => item.applied),
      [true, true, true, false, false, false]
    );

    const empty = await newDatabase('empty');
    await assert.rejects(migrator.migrate(empty, MIGRATIONS), /schema\.sql/);
  });

  it('para na migração que falhar, sem registrá-la, e continua dali depois de corrigida', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migrations-'));
    const write = (name, sql) => fs.writeFileSync(path.join(dir, name), sql);
    write('001_ok.sql', 'CREATE TABLE one (id INT);');
    write('002_broken.sql', 'ALTER TABLE nao_existe ADD COLUMN x INT;');
    write('003_after.sql', 'CREATE TABLE three (id INT);');

    const db = await newDatabase('broken', 'CREATE TABLE users (id INT PRIMARY KEY)');
    await migrator.baseline(db, dir, 0);
    await assert.rejects(migrator.migrate(db, dir), /002_broken\.sql/);
    assert.deepEqual((await migrator.status(db, dir)).map((item) => item.applied), [true, false, false]);

    write('002_broken.sql', 'CREATE TABLE two (id INT);');
    assert.deepEqual(await migrator.migrate(db, dir), ['002_broken.sql', '003_after.sql']);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
