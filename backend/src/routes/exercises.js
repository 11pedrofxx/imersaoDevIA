const express = require('express');
const ExerciseController = require('../controllers/exerciseController');
const { verifyToken, requirePersonal } = require('../middleware/authMiddleware');

const router = express.Router();

// Edição e remoção de exercícios são exclusivas de Personal
router.use(verifyToken, requirePersonal);

/**
 * PUT /api/exercises/:id
 * Editar exercício
 */
router.put('/:id', ExerciseController.update);

/**
 * DELETE /api/exercises/:id
 * Deletar exercício
 */
router.delete('/:id', ExerciseController.remove);

module.exports = router;
