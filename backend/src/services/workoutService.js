const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const WorkoutStudent = require('../models/WorkoutStudent');
const PersonalStudent = require('../models/PersonalStudent');
const { NotFoundError, ValidationError } = require('../utils/errors');
const { currentMonth, daysInMonth, monthStart } = require('../utils/calendar');
const NotificationEvents = require('./notificationEvents');

/** Aluno como a API devolve: {id, name, email}. */
function toStudent(row) {
  return { id: row.student_id, name: row.name, email: row.email };
}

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

    // O treino nasce sem alunos (invisível para eles): o aviso sai quando o personal o atribuir
    return Workout.create(personalId, { ...data, reference_month: referenceMonth });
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
    const [exercises, students] = await Promise.all([
      Exercise.findByWorkout(workoutId),
      WorkoutStudent.listByWorkout(workoutId),
    ]);

    return { ...workout, exercises, students: students.map(toStudent) };
  }

  /**
   * Alunos do personal que podem receber treinos; recusa quem não está vinculado a ele.
   * @throws {ValidationError}
   */
  static async assertLinkedStudents(personalId, studentIds) {
    for (const studentId of studentIds) {
      if (!(await PersonalStudent.exists(personalId, studentId))) {
        throw new ValidationError('Só é possível atribuir o treino a alunos vinculados a você');
      }
    }
  }

  /**
   * Define para quais alunos o treino vale. Quem entrou recebe um aviso (se o treino está ativo);
   * quem saiu deixa de vê-lo, mas o histórico de execuções fica.
   * @param {number[]} studentIds - lista final de alunos
   */
  static async assignStudents(workoutId, personalId, studentIds) {
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);

    await WorkoutService.assertLinkedStudents(personalId, studentIds);

    const { added, removed } = await WorkoutStudent.setStudents(workoutId, studentIds);

    if (workout.status === 'active' && added.length > 0) {
      await NotificationEvents.workoutPublished(workout, false, added);
    }

    const students = await WorkoutStudent.listByWorkout(workoutId);

    return { students: students.map(toStudent), added: added.length, removed: removed.length };
  }

  /**
   * Duplica o treino como base para outro aluno: cópia ativa, com os mesmos exercícios e dias.
   * Sem `student_ids` a cópia nasce sem alunos (ninguém a vê até o personal atribuir).
   * @param {{name?: string, student_ids?: number[]}} data
   */
  static async duplicateWorkout(workoutId, personalId, data = {}) {
    const workout = await WorkoutService.getOwnedWorkout(workoutId, personalId);
    const studentIds = data.student_ids || [];

    // Valida antes de criar a cópia, para não deixar um treino órfão se algum aluno for recusado
    await WorkoutService.assertLinkedStudents(personalId, studentIds);

    const name = data.name || `${workout.name.slice(0, 245)} (cópia)`;
    const copy = await Workout.duplicate(workoutId, name);

    if (studentIds.length > 0) {
      await WorkoutStudent.setStudents(copy.id, studentIds);
      await NotificationEvents.workoutPublished(copy, false, studentIds);
    }

    const students = await WorkoutStudent.listByWorkout(copy.id);

    return { ...copy, students: students.map(toStudent) };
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

    // Voltou a ficar ativo (inativo/arquivado → ativo): avisa os alunos que recebem o treino
    if (status === 'active' && before.status !== 'active') {
      const students = await WorkoutStudent.listByWorkout(workoutId);
      await NotificationEvents.workoutPublished(updated, true, students.map((student) => student.student_id));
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
