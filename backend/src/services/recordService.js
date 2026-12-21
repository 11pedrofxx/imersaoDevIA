const ExerciseBestRecord = require('../models/ExerciseBestRecord');
const ExerciseRecord = require('../models/ExerciseRecord');
const Exercise = require('../models/Exercise');
const WorkoutExecution = require('../models/WorkoutExecution');
const { NotFoundError } = require('../utils/errors');

/**
 * Regra de record (UC012): prioriza a carga; em carga igual, vale mais repetições.
 * Se a regra mudar (ex.: carga × reps), altere só esta função.
 */
function isBetter(candidate, current) {
  if (!current) return true;

  const candidateLoad = Number(candidate.load ?? 0);
  const currentLoad = Number(current.best_load);

  if (candidateLoad !== currentLoad) return candidateLoad > currentLoad;
  return candidate.reps_done > current.best_reps;
}

class RecordService {
  /**
   * Atualiza o record do aluno no exercício se o registro bater o atual.
   * @returns {Promise<{is_new_record: boolean, previous: object|null, current: object}>}
   */
  static async updateBestRecord(studentId, exerciseId, attempt) {
    const current = await ExerciseBestRecord.find(studentId, exerciseId);

    if (isBetter(attempt, current)) {
      const load = Number(attempt.load ?? 0);
      await ExerciseBestRecord.upsert(studentId, exerciseId, attempt.reps_done, load);
      const updated = await ExerciseBestRecord.find(studentId, exerciseId);
      return { is_new_record: true, previous: current, current: updated };
    }

    return { is_new_record: false, previous: current, current };
  }

  /**
   * Todos os records do aluno
   */
  static async getMyRecords(studentId) {
    return ExerciseBestRecord.findByStudent(studentId);
  }

  /**
   * Record de um exercício com as últimas 10 tentativas (progressão)
   */
  static async getRecordDetails(studentId, exerciseId) {
    const best = await ExerciseBestRecord.find(studentId, exerciseId);

    if (!best) {
      throw new NotFoundError('Record não encontrado');
    }

    const exercise = await Exercise.findById(exerciseId);
    const attempts = await ExerciseRecord.findAttempts(studentId, exerciseId, 10);

    return {
      exercise: { id: exerciseId, name: exercise ? exercise.name : '' },
      best,
      attempts,
    };
  }

  /**
   * Histórico de execuções finalizadas do aluno
   */
  static async getExecutionHistory(studentId) {
    return WorkoutExecution.findFinishedByStudent(studentId, 50);
  }
}

// Exposta para testes da regra de record
RecordService.isBetter = isBetter;

module.exports = RecordService;
