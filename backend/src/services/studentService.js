const PersonalStudent = require('../models/PersonalStudent');
const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const { NotFoundError } = require('../utils/errors');
const { assertStudentCanAccess } = require('./workoutAccess');

class StudentService {
  /**
   * Personals aos quais o aluno está vinculado
   */
  static async getMyPersonals(studentId) {
    return PersonalStudent.findByStudent(studentId);
  }

  /**
   * Treinos ativos de um personal vinculado ao aluno, só os atribuídos a ele.
   * Sem vínculo responde 404 para não revelar a existência do personal.
   */
  static async getMyPersonalWorkouts(studentId, personalId) {
    const linked = await PersonalStudent.exists(personalId, studentId);

    if (!linked) {
      throw new NotFoundError('Personal não encontrado');
    }

    return Workout.findByPersonal(personalId, 'active', studentId);
  }

  /**
   * Detalhes de um treino ativo atribuído ao aluno.
   * Treino arquivado, de personal sem vínculo ou não atribuído a ele responde 404.
   */
  static async getWorkoutDetails(studentId, workoutId) {
    const workout = await Workout.findById(workoutId);

    await assertStudentCanAccess(studentId, workout);

    const exercises = await Exercise.findByWorkout(workoutId);

    return { ...workout, exercises };
  }
}

module.exports = StudentService;
