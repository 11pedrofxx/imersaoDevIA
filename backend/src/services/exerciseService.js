const Exercise = require('../models/Exercise');
const WorkoutService = require('./workoutService');
const { NotFoundError, ConflictError } = require('../utils/errors');

class ExerciseService {
  /**
   * Buscar exercício garantindo que o treino pertence ao personal informado.
   * @param {number} exerciseId
   * @param {number} personalId
   * @returns {Promise<object>} Exercício (com workout_id e personal_id)
   */
  static async getOwnedExercise(exerciseId, personalId) {
    const exercise = await Exercise.findById(exerciseId);

    if (!exercise || exercise.personal_id !== personalId) {
      throw new NotFoundError('Exercício não encontrado');
    }

    return exercise;
  }

  /**
   * Listar exercícios de um treino do personal
   */
  static async listExercises(workoutId, personalId) {
    await WorkoutService.getOwnedWorkout(workoutId, personalId);
    return Exercise.findByWorkout(workoutId);
  }

  /**
   * Adicionar exercício ao treino.
   * Sem `order`, o exercício vai para o fim. Posição já ocupada retorna 409.
   */
  static async addExercise(workoutId, personalId, data) {
    await WorkoutService.getOwnedWorkout(workoutId, personalId);

    const order = data.order ?? (await Exercise.getNextOrder(workoutId));

    if (await Exercise.orderTaken(workoutId, order)) {
      throw new ConflictError(`Já existe um exercício na posição ${order}`);
    }

    return Exercise.create(workoutId, { ...data, order });
  }

  /**
   * Editar exercício. Trocar para uma posição ocupada retorna 409.
   */
  static async updateExercise(exerciseId, personalId, data) {
    const exercise = await ExerciseService.getOwnedExercise(exerciseId, personalId);

    if (data.order !== undefined && await Exercise.orderTaken(exercise.workout_id, data.order, exerciseId)) {
      throw new ConflictError(`Já existe um exercício na posição ${data.order}`);
    }

    await Exercise.update(exerciseId, data);

    return Exercise.findById(exerciseId);
  }

  /**
   * Deletar exercício
   */
  static async deleteExercise(exerciseId, personalId) {
    await ExerciseService.getOwnedExercise(exerciseId, personalId);
    await Exercise.delete(exerciseId);
  }
}

module.exports = ExerciseService;
