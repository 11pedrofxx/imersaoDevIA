const CatalogService = require('../services/catalogService');

class CatalogController {
  /**
   * GET /api/exercise-catalog
   */
  static async list(req, res, next) {
    try {
      const data = await CatalogService.list();
      res.json({ message: 'Catálogo listado com sucesso', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CatalogController;
