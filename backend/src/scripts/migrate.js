/* eslint-disable no-console -- comando de terminal: imprimir é a função dele */
/**
 * Uso (na pasta backend/):
 *   npm run migrate                 aplica as migrações pendentes
 *   npm run migrate -- status       mostra o que foi aplicado
 *   npm run migrate -- baseline N   registra, sem executar, que o banco já tem até a migração N
 * Usa as variáveis DATABASE_* (ou backend/.env). Em produção roda sozinho antes do backend subir.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mysql = require('mysql2/promise');
const migrator = require('../utils/migrator');

// No repositório: <raiz>/database/migrations. No container: /database/migrations (volume).
const MIGRATIONS_DIR = process.env.MIGRATIONS_DIR || path.resolve(__dirname, '../../../database/migrations');

async function main([command = 'up', argument]) {
  const connection = await mysql.createConnection({
    host: process.env.DATABASE_HOST || 'localhost',
    port: process.env.DATABASE_PORT || 3306,
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || '',
    database: process.env.DATABASE_NAME || 'academia_training',
    multipleStatements: true,
  });

  try {
    if (command === 'status') {
      for (const item of await migrator.status(connection, MIGRATIONS_DIR)) {
        console.log(`${item.applied ? 'aplicada ' : 'PENDENTE '} ${item.name}`);
      }
    } else if (command === 'baseline') {
      const number = argument === undefined ? NaN : Number(argument);
      const marked = await migrator.baseline(connection, MIGRATIONS_DIR, number);
      console.log(`Baseline registrado (${marked.length} migração(ões) marcada(s) como já aplicadas).`);
    } else if (command === 'up') {
      const done = await migrator.migrate(connection, MIGRATIONS_DIR, console.log);
      console.log(done.length ? `${done.length} migração(ões) aplicada(s).` : 'Banco em dia: nada a aplicar.');
    } else {
      throw new Error(`Comando desconhecido: ${command} (use status, baseline N ou nada)`);
    }
  } finally {
    await connection.end();
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`❌ ${error.message}`);
  process.exit(1);
});
