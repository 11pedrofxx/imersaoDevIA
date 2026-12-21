const PersonalStudent = require('../models/PersonalStudent');
const StudentNote = require('../models/StudentNote');
const StudentHistory = require('../models/StudentHistory');
const { NotFoundError } = require('../utils/errors');

function excerpt(text) {
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

class StudentManagementService {
  /** Garante que o aluno é do personal; devolve os dados do vínculo. */
  static async getLinkedStudent(personalId, studentId) {
    const students = await PersonalStudent.findByPersonal(personalId);
    const student = students.find((s) => s.student_id === studentId);

    if (!student) throw new NotFoundError('Aluno não encontrado entre seus alunos');
    return student;
  }

  static async detail(personalId, studentId) {
    return StudentManagementService.getLinkedStudent(personalId, studentId);
  }

  static async listNotes(personalId, studentId) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    return StudentNote.list(personalId, studentId);
  }

  static async addNote(personalId, studentId, body) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    const note = await StudentNote.create(personalId, studentId, body);
    await StudentHistory.add(personalId, studentId, 'note_added', excerpt(body));
    return note;
  }

  static async updateNote(personalId, studentId, noteId, body) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    const note = await StudentNote.findOwned(noteId, personalId, studentId);
    if (!note) throw new NotFoundError('Anotação não encontrada');

    if (note.body !== body) {
      await StudentNote.update(noteId, body);
      await StudentHistory.add(personalId, studentId, 'note_edited', excerpt(body));
    }

    return StudentNote.findOwned(noteId, personalId, studentId);
  }

  static async removeNote(personalId, studentId, noteId) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    const note = await StudentNote.findOwned(noteId, personalId, studentId);
    if (!note) throw new NotFoundError('Anotação não encontrada');

    await StudentNote.delete(noteId);
    await StudentHistory.add(personalId, studentId, 'note_removed', excerpt(note.body));
  }

  static async history(personalId, studentId) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    return StudentHistory.list(personalId, studentId);
  }
}

module.exports = StudentManagementService;
