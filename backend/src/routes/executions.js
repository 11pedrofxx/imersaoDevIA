const express = require('express');
const { ExecutionController } = require('../controllers/executionController');
const { verifyToken, requireStudent } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/executions/history
 * Histórico de execuções finalizadas (Aluno)
 */
router.get('/history', verifyToken, requireStudent, ExecutionController.history);

/**
 * GET /api/executions/suggestions/:workoutId
 * Meta sugerida e séries anteriores de cada exercício do treino (Aluno)
 */
router.get('/suggestions/:workoutId', verifyToken, requireStudent, ExecutionController.suggestions);

/**
 * POST /api/executions/:executionId/record
 * Registrar um exercício feito (Aluno)
 */
router.post('/:executionId/record', verifyToken, requireStudent, ExecutionController.record);

/**
 * POST /api/executions/:executionId/finish
 * Finalizar execução e obter o resumo (Aluno)
 */
router.post('/:executionId/finish', verifyToken, requireStudent, ExecutionController.finish);

module.exports = router;
