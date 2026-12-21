const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const PersonalStudent = require('../models/PersonalStudent');
const WorkoutExecution = require('../models/WorkoutExecution');
const ExerciseRecord = require('../models/ExerciseRecord');
const RecordService = require('./recordService');
const { NotFoundError, ConflictError } = require('../utils/errors');

class ExecutionService {
  /**
   * Iniciar execução de um treino ativo de personal vinculado.
   * Se já há execução em andamento para o treino, retoma a mesma.
   * @returns {Promise<{execution: object, exercises: object[], resumed: boolean}>}
   */
  static async startExecution(studentId, workoutId) {
    const workout = await Workout.findById(workoutId);

    if (!workout || workout.status !== 'active') {
      throw new NotFoundError('Treino não encontrado');
    }

    const linked = await PersonalStudent.exists(workout.personal_id, studentId);

    if (!linked) {
      throw new NotFoundError('Treino não encontrado');
    }

    const open = await WorkoutExecution.findOpen(studentId, workoutId);
    const execution = open || (await WorkoutExecution.create(studentId, workoutId));
    const exercises = await Exercise.findByWorkout(workoutId, { type: 'strength' });

    return { execution, exercises, resumed: Boolean(open) };
  }

  /**
   * Garante que a execução existe, pertence ao aluno e ainda está em andamento.
   */
  static async getOpenExecutionOrFail(studentId, executionId) {
    const execution = await WorkoutExecution.findById(executionId);

    if (!execution || execution.student_id !== studentId) {
      throw new NotFoundError('Execução não encontrada');
    }

    if (execution.duration !== null) {
      throw new ConflictError('Esta execução já foi finalizada');
    }

    return execution;
  }

  /**
   * Registrar um exercício feito na execução. Atualiza o record se bater o anterior.
   */
  static async recordExercise(studentId, executionId, data) {
    const execution = await ExecutionService.getOpenExecutionOrFail(studentId, executionId);
    const exercise = await Exercise.findById(data.exercise_id);

    // Cardio aparece no treino, mas a execução registra só musculação (séries, reps e carga)
    if (!exercise || exercise.workout_id !== execution.workout_id || exercise.type !== 'strength') {
      throw new NotFoundError('Exercício não pertence a este treino');
    }

    const record = await ExerciseRecord.create(executionId, exercise.id, data);
    const best = await RecordService.updateBestRecord(studentId, exercise.id, data);

    return { record, best, is_new_record: best.is_new_record };
  }

  /**
   * Finalizar execução e devolver o resumo comparando com os mínimos prescritos.
   */
  static async finishExecution(studentId, executionId) {
    await ExecutionService.getOpenExecutionOrFail(studentId, executionId);

    const finished = await WorkoutExecution.finish(executionId);
    const exercises = await Exercise.findByWorkout(finished.workout_id, { type: 'strength' });
    const records = await ExerciseRecord.findByExecution(executionId);

    const items = exercises.map((exercise) => {
      const mine = records.filter((r) => r.exercise_id === exercise.id);
      const done = mine.length > 0;
      const bestSeries = done ? Math.max(...mine.map((r) => r.series_done)) : 0;
      const bestReps = done ? Math.max(...mine.map((r) => r.reps_done)) : 0;

      return {
        exercise_id: exercise.id,
        name: exercise.name,
        min_series: exercise.min_series,
        min_reps: exercise.min_reps,
        series_done: bestSeries,
        reps_done: bestReps,
        completed: done,
        meets_minimum: done && bestSeries >= exercise.min_series && bestReps >= exercise.min_reps,
      };
    });

    return {
      execution: finished,
      duration: finished.duration,
      exercises_total: exercises.length,
      exercises_completed: items.filter((i) => i.completed).length,
      items,
    };
  }
}

module.exports = ExecutionService;
