const PersonalStudent = require('../models/PersonalStudent');
const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const { NotFoundError } = require('../utils/errors');

class StudentService {
  /**
   * Personals aos quais o aluno está vinculado
   */
  static async getMyPersonals(studentId) {
    return PersonalStudent.findByStudent(studentId);
  }

  /**
   * Treinos ativos de um personal vinculado ao aluno.
   * Sem vínculo responde 404 para não revelar a existência do personal.
   */
  static async getMyPersonalWorkouts(studentId, personalId) {
    const linked = await PersonalStudent.exists(personalId, studentId);

    if (!linked) {
      throw new NotFoundError('Personal não encontrado');
    }

    return Workout.findByPersonal(personalId, 'active');
  }

  /**
   * Detalhes de um treino ativo de um personal vinculado.
   * Treino arquivado ou de personal sem vínculo responde 404.
   */
  static async getWorkoutDetails(studentId, workoutId) {
    const workout = await Workout.findById(workoutId);

    if (!workout || workout.status !== 'active') {
      throw new NotFoundError('Treino não encontrado');
    }

    const linked = await PersonalStudent.exists(workout.personal_id, studentId);

    if (!linked) {
      throw new NotFoundError('Treino não encontrado');
    }

    const exercises = await Exercise.findByWorkout(workoutId);

    return { ...workout, exercises };
  }
}

module.exports = StudentService;
