const Exercise = require('../models/Exercise');
const WorkoutService = require('./workoutService');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');
const { assertValidDay } = require('../utils/calendar');

const STRENGTH_FIELDS = ['min_series', 'min_reps', 'progression_step'];
const CARDIO_FIELDS = ['duration_min', 'distance_km', 'intensity', 'target_hr', 'cardio_moment'];

/** Texto vazio vira null (intensidade e notas opcionais). */
function clean(data) {
  const result = { ...data };
  if (result.intensity === '') result.intensity = null;
  return result;
}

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
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);

    if (data.day_index !== undefined && data.day_index !== null) {
      assertValidDay(workout, data.day_index);
    }

    const order = data.order ?? (await Exercise.getNextOrder(workoutId));

    if (await Exercise.orderTaken(workoutId, order)) {
      throw new ConflictError(`Já existe um exercício na posição ${order}`);
    }

    return Exercise.create(workoutId, { ...clean(data), order });
  }

  /**
   * Editar exercício. Trocar para uma posição ocupada retorna 409.
   */
  static async updateExercise(exerciseId, personalId, data) {
    const exercise = await ExerciseService.getOwnedExercise(exerciseId, personalId);

    if (data.order !== undefined && await Exercise.orderTaken(exercise.workout_id, data.order, exerciseId)) {
      throw new ConflictError(`Já existe um exercício na posição ${data.order}`);
    }

    if (data.day_index !== undefined && data.day_index !== null) {
      assertValidDay({ period: exercise.workout_period, reference_month: exercise.reference_month }, data.day_index);
    }

    const foreign = exercise.type === 'cardio' ? STRENGTH_FIELDS : CARDIO_FIELDS;

    if (foreign.some((field) => data[field] !== undefined)) {
      throw new ValidationError(
        exercise.type === 'cardio'
          ? 'Séries e repetições não se aplicam a itens de cardio'
          : 'Campos de cardio não se aplicam a exercícios de musculação'
      );
    }

    await Exercise.update(exerciseId, clean(data));

    return Exercise.findById(exerciseId);
  }

  /**
   * Move o item uma posição para cima ou para baixo, trocando de lugar com o vizinho.
   * No topo (up) ou no fim (down) não há vizinho: devolve 409.
   * @returns {Promise<object[]>} Itens do treino na nova ordem
   */
  static async moveExercise(exerciseId, personalId, direction) {
    const exercise = await ExerciseService.getOwnedExercise(exerciseId, personalId);
    // Só troca de lugar com itens do mesmo dia (a ordem de cada dia é independente)
    const items = (await Exercise.findByWorkout(exercise.workout_id)).filter(
      (item) => item.day_index === exercise.day_index
    );
    const index = items.findIndex((item) => item.id === exerciseId);
    const neighbor = items[direction === 'up' ? index - 1 : index + 1];

    if (!neighbor) {
      throw new ConflictError(direction === 'up' ? 'O item já é o primeiro' : 'O item já é o último');
    }

    await Exercise.swapOrders(
      { id: exercise.id, order: exercise.order },
      { id: neighbor.id, order: neighbor.order }
    );

    return Exercise.findByWorkout(exercise.workout_id);
  }

  /**
   * Copia os itens de um dia para outros dias do calendário do treino.
   * mode 'append' soma aos itens já existentes; 'replace' substitui os itens dos dias de destino.
   * @returns {Promise<{copied: number, removed: number, exercises: object[]}>}
   */
  static async copyDay(workoutId, personalId, { from_day, to_days, mode }) {
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);

    assertValidDay(workout, from_day);
    to_days.forEach((day) => assertValidDay(workout, day));

    if (to_days.includes(from_day)) {
      throw new ValidationError('O dia de destino não pode ser o mesmo dia de origem');
    }

    const sourceItems = await Exercise.findByWorkout(workoutId, { day: from_day });
    if (sourceItems.length === 0) {
      throw new ValidationError('O dia de origem não tem exercícios para copiar');
    }

    const result = await Exercise.copyDay(workoutId, from_day, to_days, mode);

    return { ...result, exercises: await Exercise.findByWorkout(workoutId) };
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
