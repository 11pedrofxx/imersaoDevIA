const PersonalStudent = require('../models/PersonalStudent');
const WorkoutStudent = require('../models/WorkoutStudent');
const { NotFoundError } = require('../utils/errors');

/**
 * Regra única de acesso do aluno a um treino: o treino existe, está ativo, o aluno está vinculado
 * ao personal dono e o treino foi atribuído a ele.
 * Qualquer falha responde 404 igual, para não revelar a existência de treinos de outras pessoas.
 * @param {number} studentId
 * @param {object|null} workout - treino já carregado (Workout.findById)
 * @throws {NotFoundError}
 */
async function assertStudentCanAccess(studentId, workout) {
  if (
    !workout ||
    workout.status !== 'active' ||
    !(await PersonalStudent.exists(workout.personal_id, studentId)) ||
    !(await WorkoutStudent.exists(workout.id, studentId))
  ) {
    throw new NotFoundError('Treino não encontrado');
  }
}

module.exports = { assertStudentCanAccess };
