require('dotenv').config();
const app = require('./src/app');
const CatalogService = require('./src/services/catalogService');
const Scheduler = require('./src/services/scheduler');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Server rodando na porta ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);

  // Mantém a biblioteca de exercícios em sincronia com src/data/exerciseCatalog.js
  CatalogService.seed()
    .then((count) => console.log(`📚 Catálogo de exercícios sincronizado (${count} itens)`))
    .catch((err) => console.error('⚠️  Não foi possível sincronizar o catálogo (a migration foi aplicada?):', err.message));

  // Aviso periódico de alunos parados
  Scheduler.start();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM recebido. Encerrando gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT recebido. Encerrando gracefully...');
  process.exit(0);
});
