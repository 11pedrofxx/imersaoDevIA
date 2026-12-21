const ExerciseCatalog = require('../models/ExerciseCatalog');
const { buildCatalog } = require('../data/exerciseCatalog');

class CatalogService {
  /**
   * Catálogo completo (a biblioteca filtra e busca no cliente: são poucas dezenas de itens)
   */
  static async list() {
    return ExerciseCatalog.findAll();
  }

  /**
   * Garante que a tabela reflete o arquivo de dados. Idempotente: roda a cada boot.
   */
  static async seed() {
    const items = buildCatalog();
    await ExerciseCatalog.upsertMany(items);
    return items.length;
  }
}

module.exports = CatalogService;
