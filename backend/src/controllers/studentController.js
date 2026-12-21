const StudentService = require('../services/studentService');

class StudentController {
  /**
   * GET /api/students/my-personals
   */
  static async getMyPersonals(req, res, next) {
    try {
      const data = await StudentService.getMyPersonals(req.user.studentId);
      res.json({ message: 'Personals listados com sucesso', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = StudentController;
