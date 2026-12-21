const express = require('express');
const CatalogController = require('../controllers/catalogController');
const { verifyToken, requirePersonal } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/exercise-catalog
 * Biblioteca de exercícios (usada pelo Personal ao montar o treino)
 */
router.get('/', verifyToken, requirePersonal, CatalogController.list);

module.exports = router;
