const express = require('express');
const { RecordController } = require('../controllers/executionController');
const { verifyToken, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/records
 * Meus records (Aluno)
 */
router.get('/', verifyToken, requireStudent, RecordController.list);

/**
 * GET /api/records/:exerciseId
 * Detalhe do record com as últimas tentativas (Aluno)
 */
router.get('/:exerciseId', verifyToken, requireStudent, RecordController.details);

module.exports = router;
