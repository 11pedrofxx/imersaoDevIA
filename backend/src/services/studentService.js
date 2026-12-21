const PersonalStudent = require('../models/PersonalStudent');

class StudentService {
  /**
   * Personals aos quais o aluno está vinculado
   */
  static async getMyPersonals(studentId) {
    return PersonalStudent.findByStudent(studentId);
  }
}

module.exports = StudentService;
