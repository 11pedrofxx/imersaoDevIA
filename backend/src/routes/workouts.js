const express = require('express');
const WorkoutController = require('../controllers/workoutController');
const ExerciseController = require('../controllers/exerciseController');
const { verifyToken, requirePersonal } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas as rotas de treino são exclusivas de Personal (1.7 abre leitura para aluno)
router.use(verifyToken, requirePersonal);

/**
 * POST /api/workouts
 * Criar treino
 */
router.post('/', WorkoutController.create);

/**
 * GET /api/workouts
 * Listar meus treinos (?status=active|inactive|archived)
 */
router.get('/', WorkoutController.list);

/**
 * GET /api/workouts/:id
 * Detalhes do treino com exercícios
 */
router.get('/:id', WorkoutController.getById);

/**
 * PUT /api/workouts/:id
 * Editar treino
 */
router.put('/:id', WorkoutController.update);

/**
 * DELETE /api/workouts/:id
 * Deletar treino
 */
router.delete('/:id', WorkoutController.remove);

/**
 * PATCH /api/workouts/:id/status
 * Mudar status do treino
 */
router.patch('/:id/status', WorkoutController.changeStatus);

/**
 * GET /api/workouts/:workoutId/exercises
 * Listar exercícios do treino
 */
router.get('/:workoutId/exercises', ExerciseController.listByWorkout);

/**
 * POST /api/workouts/:workoutId/exercises
 * Adicionar exercício ao treino
 */
router.post('/:workoutId/exercises', ExerciseController.create);

module.exports = router;
