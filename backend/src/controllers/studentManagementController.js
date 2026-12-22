const StudentManagementService = require('../services/studentManagementService');
const StudentImportService = require('../services/studentImportService');
const { validate, parseId } = require('../validators/validate');
const { noteSchema, importSchema, assignWorkoutsSchema } = require('../validators/studentManagementValidator');

const studentId = (req) => parseId(req.params.studentId, 'ID do aluno');

class StudentManagementController {
  static async importStudents(req, res, next) {
    try {
      const data = await StudentImportService.run(req.user.personalId, validate(req.body, importSchema));
      const message = data.dry_run ? 'Arquivo analisado' : 'Importação concluída';
      res.status(data.dry_run ? 200 : 201).json({ message, data });
    } catch (err) {
      next(err);
    }
  }

  static async detail(req, res, next) {
    try {
      const data = await StudentManagementService.detail(req.user.personalId, studentId(req));
      res.json({ message: 'Aluno', data });
    } catch (err) {
      next(err);
    }
  }

  static async listWorkouts(req, res, next) {
    try {
      const data = await StudentManagementService.listWorkouts(req.user.personalId, studentId(req));
      res.json({ message: 'Treinos do aluno', data });
    } catch (err) {
      next(err);
    }
  }

  static async assignWorkouts(req, res, next) {
    try {
      const { workout_ids: workoutIds } = validate(req.body, assignWorkoutsSchema);
      const data = await StudentManagementService.assignWorkouts(req.user.personalId, studentId(req), workoutIds);
      res.json({ message: 'Treinos do aluno atualizados com sucesso', data });
    } catch (err) {
      next(err);
    }
  }

  static async listNotes(req, res, next) {
    try {
      const data = await StudentManagementService.listNotes(req.user.personalId, studentId(req));
      res.json({ message: 'Anotações', data });
    } catch (err) {
      next(err);
    }
  }

  static async addNote(req, res, next) {
    try {
      const { body } = validate(req.body, noteSchema);
      const data = await StudentManagementService.addNote(req.user.personalId, studentId(req), body);
      res.status(201).json({ message: 'Anotação salva', data });
    } catch (err) {
      next(err);
    }
  }

  static async updateNote(req, res, next) {
    try {
      const { body } = validate(req.body, noteSchema);
      const noteId = parseId(req.params.noteId, 'ID da anotação');
      const data = await StudentManagementService.updateNote(req.user.personalId, studentId(req), noteId, body);
      res.json({ message: 'Anotação atualizada', data });
    } catch (err) {
      next(err);
    }
  }

  static async removeNote(req, res, next) {
    try {
      const noteId = parseId(req.params.noteId, 'ID da anotação');
      await StudentManagementService.removeNote(req.user.personalId, studentId(req), noteId);
      res.json({ message: 'Anotação removida' });
    } catch (err) {
      next(err);
    }
  }

  static async history(req, res, next) {
    try {
      const data = await StudentManagementService.history(req.user.personalId, studentId(req));
      res.json({ message: 'Histórico', data });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = StudentManagementController;
