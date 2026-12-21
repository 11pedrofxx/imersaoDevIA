const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const { NotFoundError, ValidationError } = require('../utils/errors');
const { currentMonth, daysInMonth, monthStart } = require('../utils/calendar');
const NotificationEvents = require('./notificationEvents');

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
    // Treino mensal tem calendário do mês (padrão: o mês atual); o semanal não tem mês
    const referenceMonth = data.period === 'month' ? monthStart(data.reference_month || currentMonth()) : null;

    const workout = await Workout.create(personalId, { ...data, reference_month: referenceMonth });
    await NotificationEvents.workoutPublished(workout);

    return workout;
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
   * Editar nome, período, mês de referência ou descrição do treino.
   * Trocar o período (semana <-> mês) ou o mês tira os itens afetados do calendário (`days_reset`),
   * porque o significado de "dia 3" muda.
   */
  static async updateWorkout(workoutId, personalId, data) {
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);
    const changes = { ...data };
    let daysReset = false;

    if (data.period && data.period !== workout.period) {
      daysReset = (await Exercise.clearDays(workoutId)) > 0;
      changes.reference_month = data.period === 'month' ? monthStart(data.reference_month || currentMonth()) : null;
    } else if (data.reference_month !== undefined) {
      if (workout.period !== 'month') {
        throw new ValidationError('Só treinos mensais têm mês de referência');
      }

      changes.reference_month = monthStart(data.reference_month);

      // Mês mais curto: dias que não existem mais saem do calendário
      daysReset = (await Exercise.clearDaysAbove(workoutId, daysInMonth(data.reference_month))) > 0;
    }

    await Workout.update(workoutId, changes);

    return { ...(await Workout.findById(workoutId)), days_reset: daysReset };
  }

  /**
   * Mudar status (active / inactive / archived)
   */
  static async changeStatus(workoutId, personalId, status) {
    const before = await WorkoutService.getOwnedWorkout(workoutId, personalId);
    await Workout.update(workoutId, { status });
    const updated = await Workout.findById(workoutId);

    // Voltou a ficar ativo (inativo/arquivado → ativo): avisa os alunos
    if (status === 'active' && before.status !== 'active') {
      await NotificationEvents.workoutPublished(updated, true);
    }

    return updated;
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
