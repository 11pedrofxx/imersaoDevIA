const ExerciseService = require('../services/exerciseService');
const exerciseValidator = require('../validators/exerciseValidator');
const { validate, parseId } = require('../validators/validate');

class ExerciseController {
  /**
   * GET /api/workouts/:workoutId/exercises
   * Listar exercícios de um treino
   */
  static async listByWorkout(req, res, next) {
    try {
      const workoutId = parseId(req.params.workoutId, 'ID do treino');
      const exercises = await ExerciseService.listExercises(workoutId, req.user.personalId);

      res.json({
        message: 'Exercícios listados com sucesso',
        data: exercises,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/workouts/:workoutId/exercises
   * Adicionar exercício ao treino
   */
  static async create(req, res, next) {
    try {
      const workoutId = parseId(req.params.workoutId, 'ID do treino');
      const data = validate(req.body || {}, exerciseValidator.createExerciseSchema);
      const exercise = await ExerciseService.addExercise(workoutId, req.user.personalId, data);

      res.status(201).json({
        message: 'Exercício adicionado com sucesso',
        data: exercise,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/workouts/:workoutId/days/copy
   * Copiar os exercícios de um dia para outros dias (somar ou substituir)
   */
  static async copyDay(req, res, next) {
    try {
      const workoutId = parseId(req.params.workoutId, 'ID do treino');
      const data = validate(req.body || {}, exerciseValidator.copyDaySchema);
      const result = await ExerciseService.copyDay(workoutId, req.user.personalId, data);

      res.json({
        message: data.mode === 'replace' ? 'Dia substituído com sucesso' : 'Dia copiado com sucesso',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/exercises/:id
   * Editar exercício
   */
  static async update(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do exercício');
      const data = validate(req.body || {}, exerciseValidator.updateExerciseSchema);
      const exercise = await ExerciseService.updateExercise(id, req.user.personalId, data);

      res.json({
        message: 'Exercício atualizado com sucesso',
        data: exercise,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/exercises/:id/move
   * Mover o item uma posição para cima ou para baixo
   */
  static async move(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do exercício');
      const { direction } = validate(req.body || {}, exerciseValidator.moveExerciseSchema);
      const data = await ExerciseService.moveExercise(id, req.user.personalId, direction);

      res.json({
        message: 'Item movido com sucesso',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/exercises/:id
   * Deletar exercício
   */
  static async remove(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID do exercício');
      await ExerciseService.deleteExercise(id, req.user.personalId);

      res.json({
        message: 'Exercício deletado com sucesso',
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ExerciseController;
