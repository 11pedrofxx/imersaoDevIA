import api from './api';

function toError(error) {
  return new Error(error.response?.data?.error || 'Não foi possível carregar o relatório. Tente novamente.');
}

async function get(path, params) {
  try {
    const response = await api.get(path, { params });
    return response.data.data;
  } catch (error) {
    throw toError(error);
  }
}

class ReportService {
  // ---------- Aluno ----------

  /** Resumo de evolução do período (7, 30 ou 90 dias) */
  static studentSummary(days = 30) {
    return get('/reports/student/summary', { days });
  }

  static studentExercises() {
    return get('/reports/student/exercises');
  }

  static studentExerciseProgress(exerciseId) {
    return get(`/reports/student/exercises/${exerciseId}`);
  }

  // ---------- Personal ----------

  /** Visão geral dos alunos vinculados */
  static personalOverview(days = 30) {
    return get('/reports/personal/overview', { days });
  }

  static personalStudentSummary(studentId, days = 30) {
    return get(`/reports/personal/students/${studentId}/summary`, { days });
  }

  static personalStudentExercises(studentId) {
    return get(`/reports/personal/students/${studentId}/exercises`);
  }

  static personalStudentExerciseProgress(studentId, exerciseId) {
    return get(`/reports/personal/students/${studentId}/exercises/${exerciseId}`);
  }
}

export default ReportService;
