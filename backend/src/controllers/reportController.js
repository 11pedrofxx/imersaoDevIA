const ReportService = require('../services/reportService');
const { periodQuerySchema } = require('../validators/reportValidator');
const { validate, parseId } = require('../validators/validate');

const days = (req) => validate(req.query || {}, periodQuerySchema).days;

class ReportController {
  // ---------- Aluno (os próprios dados) ----------

  /** GET /api/reports/student/summary?days=30 */
  static async studentSummary(req, res, next) {
    try {
      const data = await ReportService.studentSummary(req.user.studentId, days(req));
      res.json({ message: 'Resumo de evolução', data });
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/reports/student/exercises */
  static async studentExercises(req, res, next) {
    try {
      const data = await ReportService.studentExercises(req.user.studentId);
      res.json({ message: 'Exercícios com histórico', data });
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/reports/student/exercises/:exerciseId */
  static async studentExerciseProgress(req, res, next) {
    try {
      const exerciseId = parseId(req.params.exerciseId, 'ID do exercício');
      const data = await ReportService.exerciseProgress(req.user.studentId, exerciseId);
      res.json({ message: 'Progressão no exercício', data });
    } catch (err) {
      next(err);
    }
  }

  // ---------- Personal (alunos vinculados) ----------

  /** GET /api/reports/personal/overview?days=30 */
  static async personalOverview(req, res, next) {
    try {
      const data = await ReportService.personalOverview(req.user.personalId, days(req));
      res.json({ message: 'Visão geral dos alunos', data });
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/reports/personal/students/:studentId/summary?days=30 */
  static async personalStudentSummary(req, res, next) {
    try {
      const studentId = parseId(req.params.studentId, 'ID do aluno');
      const student = await ReportService.getLinkedStudent(req.user.personalId, studentId);
      const summary = await ReportService.studentSummary(studentId, days(req), req.user.personalId);
      res.json({ message: 'Resumo de evolução do aluno', data: { student, ...summary } });
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/reports/personal/students/:studentId/exercises */
  static async personalStudentExercises(req, res, next) {
    try {
      const studentId = parseId(req.params.studentId, 'ID do aluno');
      await ReportService.getLinkedStudent(req.user.personalId, studentId);
      const data = await ReportService.studentExercises(studentId, req.user.personalId);
      res.json({ message: 'Exercícios com histórico', data });
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/reports/personal/students/:studentId/exercises/:exerciseId */
  static async personalStudentExerciseProgress(req, res, next) {
    try {
      const studentId = parseId(req.params.studentId, 'ID do aluno');
      const exerciseId = parseId(req.params.exerciseId, 'ID do exercício');
      await ReportService.getLinkedStudent(req.user.personalId, studentId);
      const data = await ReportService.exerciseProgress(studentId, exerciseId, req.user.personalId);
      res.json({ message: 'Progressão no exercício', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ReportController;
