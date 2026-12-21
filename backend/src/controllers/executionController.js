const ExecutionService = require('../services/executionService');
const RecordService = require('../services/recordService');
const ProgressionService = require('../services/progressionService');
const { recordExerciseSchema, startExecutionSchema } = require('../validators/executionValidator');
const { validate, parseId } = require('../validators/validate');

class ExecutionController {
  /**
   * POST /api/workouts/:id/execute
   */
  static async start(req, res, next) {
    try {
      const workoutId = parseId(req.params.id, 'ID do treino');
      const { day } = validate(req.body || {}, startExecutionSchema);
      const result = await ExecutionService.startExecution(req.user.studentId, workoutId, day);

      res.status(result.resumed ? 200 : 201).json({
        message: result.resumed ? 'Execução retomada' : 'Execução iniciada',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/executions/:executionId/record
   */
  static async record(req, res, next) {
    try {
      const executionId = parseId(req.params.executionId, 'ID da execução');
      const data = validate(req.body || {}, recordExerciseSchema);
      const result = await ExecutionService.recordExercise(req.user.studentId, executionId, data);

      res.status(201).json({ message: 'Exercício registrado', data: result });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/executions/:executionId/finish
   */
  static async finish(req, res, next) {
    try {
      const executionId = parseId(req.params.executionId, 'ID da execução');
      const data = await ExecutionService.finishExecution(req.user.studentId, executionId);

      res.json({ message: 'Execução finalizada', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/executions/history
   */
  static async history(req, res, next) {
    try {
      const data = await RecordService.getExecutionHistory(req.user.studentId);
      res.json({ message: 'Histórico listado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/executions/suggestions/:workoutId
   */
  static async suggestions(req, res, next) {
    try {
      const workoutId = parseId(req.params.workoutId, 'ID do treino');
      const data = await ProgressionService.forWorkout(req.user.studentId, workoutId);
      res.json({ message: 'Sugestões de meta', data });
    } catch (err) {
      next(err);
    }
  }
}

class RecordController {
  /**
   * GET /api/records
   */
  static async list(req, res, next) {
    try {
      const data = await RecordService.getMyRecords(req.user.studentId);
      res.json({ message: 'Records listados', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/records/:exerciseId
   */
  static async details(req, res, next) {
    try {
      const exerciseId = parseId(req.params.exerciseId, 'ID do exercício');
      const data = await RecordService.getRecordDetails(req.user.studentId, exerciseId);
      res.json({ message: 'Record encontrado', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { ExecutionController, RecordController };
