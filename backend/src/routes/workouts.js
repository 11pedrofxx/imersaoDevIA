const express = require('express');
const WorkoutController = require('../controllers/workoutController');
const ExerciseController = require('../controllers/exerciseController');
const { ExecutionController } = require('../controllers/executionController');
const { verifyToken, requirePersonal, requireStudent, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * GET /api/workouts/personal/:personalId
 * Treinos ativos de um personal vinculado (Aluno)
 * Declarada antes de /:id para não ser lida como id.
 */
router.get('/personal/:personalId', verifyToken, requireStudent, WorkoutController.listForStudent);

/**
 * GET /api/workouts/:id
 * Detalhes do treino com exercícios (Personal dono ou Aluno vinculado a treino ativo)
 */
router.get('/:id', verifyToken, requireRole(['personal', 'student']), WorkoutController.getById);

/**
 * POST /api/workouts/:id/execute
 * Iniciar (ou retomar) execução de um treino ativo de personal vinculado (Aluno)
 */
router.post('/:id/execute', verifyToken, requireStudent, ExecutionController.start);

// As rotas abaixo são exclusivas de Personal
/**
 * POST /api/workouts
 * Criar treino
 */
router.post('/', verifyToken, requirePersonal, WorkoutController.create);

/**
 * GET /api/workouts
 * Listar meus treinos (?status=active|inactive|archived)
 */
router.get('/', verifyToken, requirePersonal, WorkoutController.list);

/**
 * PUT /api/workouts/:id
 * Editar treino
 */
router.put('/:id', verifyToken, requirePersonal, WorkoutController.update);

/**
 * DELETE /api/workouts/:id
 * Deletar treino
 */
router.delete('/:id', verifyToken, requirePersonal, WorkoutController.remove);

/**
 * PATCH /api/workouts/:id/status
 * Mudar status do treino
 */
router.patch('/:id/status', verifyToken, requirePersonal, WorkoutController.changeStatus);

/**
 * GET /api/workouts/:workoutId/exercises
 * Listar exercícios do treino
 */
router.get('/:workoutId/exercises', verifyToken, requirePersonal, ExerciseController.listByWorkout);

/**
 * POST /api/workouts/:workoutId/exercises
 * Adicionar exercício ao treino
 */
router.post('/:workoutId/exercises', verifyToken, requirePersonal, ExerciseController.create);

/**
 * POST /api/workouts/:workoutId/days/copy
 * Copiar os exercícios de um dia para outros dias (mode: append | replace)
 */
router.post('/:workoutId/days/copy', verifyToken, requirePersonal, ExerciseController.copyDay);

module.exports = router;
