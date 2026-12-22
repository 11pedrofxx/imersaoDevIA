const PersonalStudent = require('../models/PersonalStudent');
const StudentNote = require('../models/StudentNote');
const StudentHistory = require('../models/StudentHistory');
const Workout = require('../models/Workout');
const WorkoutStudent = require('../models/WorkoutStudent');
const NotificationEvents = require('./notificationEvents');
const { NotFoundError, ValidationError } = require('../utils/errors');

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

  /** Treinos que o aluno recebe deste personal. */
  static async listWorkouts(personalId, studentId) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);
    return WorkoutStudent.listWorkoutsOfStudent(personalId, studentId);
  }

  /**
   * Define quais treinos do personal o aluno recebe (lista final). Treinos novos ativos geram aviso ao aluno;
   * quem sai da lista deixa de ver o treino, mas o histórico de execuções fica.
   * Qualquer treino que não seja do personal recusa a lista inteira.
   */
  static async assignWorkouts(personalId, studentId, workoutIds) {
    await StudentManagementService.getLinkedStudent(personalId, studentId);

    const workouts = [];
    for (const workoutId of workoutIds) {
      const workout = await Workout.findById(workoutId);

      if (!workout || workout.personal_id !== personalId) {
        throw new ValidationError('Só é possível atribuir treinos que são seus');
      }

      workouts.push(workout);
    }

    const { added, removed } = await WorkoutStudent.setWorkoutsForStudent(personalId, studentId, workoutIds);

    for (const workout of workouts.filter((item) => added.includes(item.id) && item.status === 'active')) {
      await NotificationEvents.workoutPublished(workout, false, [studentId]);
    }

    return {
      workouts: await WorkoutStudent.listWorkoutsOfStudent(personalId, studentId),
      added: added.length,
      removed: removed.length,
    };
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
