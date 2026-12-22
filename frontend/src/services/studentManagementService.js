import api from './api';

async function request(promise) {
  try {
    const response = await promise;
    return response.data.data;
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Não foi possível concluir a ação. Tente novamente.');
  }
}

const base = (id) => `/personal/students/${id}`;

/** Gestão de alunos do personal: importação CSV, anotações e histórico (fase 2.3). */
class StudentManagementService {
  static listStudents() {
    return request(api.get('/personals/my-students'));
  }

  static detail(studentId) {
    return request(api.get(base(studentId)));
  }

  static remove(studentId) {
    return request(api.delete(`/personals/remove-student/${studentId}`));
  }

  /** dryRun = true só confere o arquivo, sem criar nada */
  static importCsv(csv, dryRun) {
    return request(api.post('/personal/students/import', { csv, dry_run: dryRun }));
  }

  /** Treinos que o aluno recebe deste personal. */
  static workouts(studentId) {
    return request(api.get(`${base(studentId)}/workouts`));
  }

  /** Define os treinos do aluno (lista final de ids). Devolve {workouts, added, removed}. */
  static assignWorkouts(studentId, workoutIds) {
    return request(api.put(`${base(studentId)}/workouts`, { workout_ids: workoutIds }));
  }

  static notes(studentId) {
    return request(api.get(`${base(studentId)}/notes`));
  }

  static addNote(studentId, body) {
    return request(api.post(`${base(studentId)}/notes`, { body }));
  }

  static updateNote(studentId, noteId, body) {
    return request(api.put(`${base(studentId)}/notes/${noteId}`, { body }));
  }

  static removeNote(studentId, noteId) {
    return request(api.delete(`${base(studentId)}/notes/${noteId}`));
  }

  static history(studentId) {
    return request(api.get(`${base(studentId)}/history`));
  }
}

export default StudentManagementService;
