const PersonalService = require('../services/personalService');
const personalValidator = require('../validators/personalValidator');
const { validate, parseId } = require('../validators/validate');

class PersonalController {
  /**
   * GET /api/personals/my-code
   */
  static async getMyCode(req, res, next) {
    try {
      const data = await PersonalService.getMyCode(req.user.personalId);
      res.json({ message: 'Código encontrado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/personals/generate-code
   */
  static async generateNewCode(req, res, next) {
    try {
      const data = await PersonalService.generateNewCode(req.user.personalId);
      res.status(201).json({ message: 'Novo código gerado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/personals/lookup/:code
   * Aluno confere o personal dono do código antes de vincular
   */
  static async lookupByCode(req, res, next) {
    try {
      const { code } = validate({ code: req.params.code }, personalValidator.linkStudentSchema);
      const data = await PersonalService.lookupByCode(code);
      res.json({ message: 'Personal encontrado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/personals/link-student
   * Aluno vincula-se ao personal informando o código
   */
  static async linkStudent(req, res, next) {
    try {
      const { code } = validate(req.body || {}, personalValidator.linkStudentSchema);
      const data = await PersonalService.linkStudent(req.user.studentId, code);
      res.status(201).json({ message: 'Vinculação realizada com sucesso', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/personals/unlink-student/:personalId
   * Aluno desvincula-se de um personal
   */
  static async unlinkStudent(req, res, next) {
    try {
      const personalId = parseId(req.params.personalId, 'ID do personal');
      await PersonalService.unlinkStudent(req.user.studentId, personalId);
      res.json({ message: 'Vinculação removida com sucesso' });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/personals/my-students
   */
  static async getMyStudents(req, res, next) {
    try {
      const data = await PersonalService.getMyStudents(req.user.personalId);
      res.json({ message: 'Alunos listados com sucesso', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/personals/remove-student/:studentId
   */
  static async removeStudent(req, res, next) {
    try {
      const studentId = parseId(req.params.studentId, 'ID do aluno');
      await PersonalService.removeStudent(req.user.personalId, studentId);
      res.json({ message: 'Aluno removido com sucesso' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = PersonalController;
