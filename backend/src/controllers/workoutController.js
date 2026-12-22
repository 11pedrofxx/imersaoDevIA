const WorkoutService = require('../services/workoutService');
const StudentService = require('../services/studentService');
const workoutValidator = require('../validators/workoutValidator');
const { validate, parseId } = require('../validators/validate');

class WorkoutController {
  /**
   * POST /api/workouts
   * Criar treino
   */
  static async create(req, res, next) {
    try {
      const data = validate(req.body || {}, workoutValidator.createWorkoutSchema);
      const workout = await WorkoutService.createWorkout(req.user.personalId, data);

      res.status(201).json({
        message: 'Treino criado com sucesso',
        data: workout,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/workouts?status=active
   * Listar treinos do personal logado
   */
  static async list(req, res, next) {
    try {
      const { status } = validate(req.query, workoutValidator.listWorkoutsQuerySchema);
      const workouts = await WorkoutService.getWorkouts(req.user.personalId, status);

      res.json({
        message: 'Treinos listados com sucesso',
        data: workouts,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/workouts/:id
   * Detalhes do treino com exercícios
   */
  static async getById(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      const workout = req.user.type === 'student'
        ? await StudentService.getWorkoutDetails(req.user.studentId, id)
        : await WorkoutService.getWorkoutDetails(id, req.user.personalId);

      res.json({
        message: 'Treino encontrado',
        data: workout,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/workouts/:id
   * Editar treino
   */
  static async update(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      const data = validate(req.body || {}, workoutValidator.updateWorkoutSchema);
      const workout = await WorkoutService.updateWorkout(id, req.user.personalId, data);

      res.json({
        message: 'Treino atualizado com sucesso',
        data: workout,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/workouts/:id
   * Deletar treino
   */
  static async remove(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      await WorkoutService.deleteWorkout(id, req.user.personalId);

      res.json({
        message: 'Treino deletado com sucesso',
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/workouts/:id/status
   * Mudar status do treino
   */
  static async changeStatus(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      const { status } = validate(req.body || {}, workoutValidator.changeStatusSchema);
      const workout = await WorkoutService.changeStatus(id, req.user.personalId, status);

      res.json({
        message: 'Status do treino atualizado com sucesso',
        data: workout,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/workouts/:id/students
   * Definir para quais alunos o treino vale (lista final)
   */
  static async assignStudents(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      const { student_ids: studentIds } = validate(req.body || {}, workoutValidator.assignStudentsSchema);
      const data = await WorkoutService.assignStudents(id, req.user.personalId, studentIds);

      res.json({
        message: 'Alunos do treino atualizados com sucesso',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/workouts/:id/duplicate
   * Duplicar o treino (opcionalmente já atribuindo a alunos)
   */
  static async duplicate(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do treino');
      const data = validate(req.body || {}, workoutValidator.duplicateWorkoutSchema);
      const workout = await WorkoutService.duplicateWorkout(id, req.user.personalId, data);

      res.status(201).json({
        message: 'Treino duplicado com sucesso',
        data: workout,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/workouts/personal/:personalId
   * Aluno lista os treinos ativos de um personal vinculado
   */
  static async listForStudent(req, res, next) {
    try {
      const personalId = parseId(req.params.personalId, 'ID do personal');
      const workouts = await StudentService.getMyPersonalWorkouts(req.user.studentId, personalId);

      res.json({
        message: 'Treinos listados com sucesso',
        data: workouts,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = WorkoutController;
