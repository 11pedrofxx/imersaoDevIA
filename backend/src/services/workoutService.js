const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const { NotFoundError } = require('../utils/errors');

class WorkoutService {
  /**
   * Buscar treino garantindo que pertence ao personal informado.
   * Treino de outro personal responde 404 para não vazar a existência do recurso.
   * @param {number} workoutId
   * @param {number} personalId
   * @returns {Promise<object>} Treino
   */
  static async getOwnedWorkout(workoutId, personalId) {
    const workout = await Workout.findById(workoutId);

    if (!workout || workout.personal_id !== personalId) {
      throw new NotFoundError('Treino não encontrado');
    }

    return workout;
  }

  /**
   * Criar treino
   */
  static async createWorkout(personalId, data) {
    return Workout.create(personalId, data);
  }

  /**
   * Listar treinos do personal (filtro opcional por status)
   */
  static async getWorkouts(personalId, status = null) {
    return Workout.findByPersonal(personalId, status);
  }

  /**
   * Detalhes do treino com a lista de exercícios
   */
  static async getWorkoutDetails(workoutId, personalId) {
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);
    const exercises = await Exercise.findByWorkout(workoutId);

    return { ...workout, exercises };
  }

  /**
   * Editar nome, período ou descrição do treino
   */
  static async updateWorkout(workoutId, personalId, data) {
    await WorkoutService.getOwnedWorkout(workoutId, personalId);
    await Workout.update(workoutId, data);

    return Workout.findById(workoutId);
  }

  /**
   * Mudar status (active / inactive / archived)
   */
  static async changeStatus(workoutId, personalId, status) {
    await WorkoutService.getOwnedWorkout(workoutId, personalId);
    await Workout.update(workoutId, { status });

    return Workout.findById(workoutId);
  }

  /**
   * Deletar treino (e seus exercícios, em cascata)
   */
  static async deleteWorkout(workoutId, personalId) {
    await WorkoutService.getOwnedWorkout(workoutId, personalId);
    await Workout.delete(workoutId);
  }
}

module.exports = WorkoutService;
