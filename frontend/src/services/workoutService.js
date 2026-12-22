import api from './api';

/**
 * Converte erro do Axios em Error com a mensagem da API.
 * O backend sempre responde { error: '...' } nos erros da aplicação.
 */
function toError(error) {
  const message =
    error.response?.data?.error || 'Não foi possível concluir a ação. Tente novamente.';
  return new Error(message);
}

/**
 * Executa a requisição e devolve o campo `data` da resposta.
 */
async function request(promise) {
  try {
    const response = await promise;
    return response.data.data;
  } catch (error) {
    throw toError(error);
  }
}

class WorkoutService {
  /**
   * Listar meus treinos
   * @param {string|null} status - 'active' | 'inactive' | 'archived' (opcional)
   */
  static list(status = null) {
    return request(api.get('/workouts', { params: status ? { status } : {} }));
  }

  /**
   * Detalhes do treino com exercícios
   */
  static getById(id) {
    return request(api.get(`/workouts/${id}`));
  }

  /**
   * Treinos ativos de um personal vinculado (aluno)
   * @param {number} personalId
   */
  static listForStudent(personalId) {
    return request(api.get(`/workouts/personal/${personalId}`));
  }

  static create(data) {
    return request(api.post('/workouts', data));
  }

  static update(id, data) {
    return request(api.put(`/workouts/${id}`, data));
  }

  static changeStatus(id, status) {
    return request(api.patch(`/workouts/${id}/status`, { status }));
  }

  static remove(id) {
    return request(api.delete(`/workouts/${id}`));
  }

  static addExercise(workoutId, data) {
    return request(api.post(`/workouts/${workoutId}/exercises`, data));
  }

  static updateExercise(exerciseId, data) {
    return request(api.put(`/exercises/${exerciseId}`, data));
  }

  static removeExercise(exerciseId) {
    return request(api.delete(`/exercises/${exerciseId}`));
  }

  /**
   * Move o item uma posição para cima ('up') ou para baixo ('down')
   */
  static moveExercise(exerciseId, direction) {
    return request(api.patch(`/exercises/${exerciseId}/move`, { direction }));
  }

  /**
   * Copia os exercícios de um dia para outros dias.
   * @param {{from_day: number, to_days: number[], mode: 'append'|'replace'}} payload
   */
  static copyDay(workoutId, payload) {
    return request(api.post(`/workouts/${workoutId}/days/copy`, payload));
  }

  /**
   * Define para quais alunos o treino vale (lista final de ids de aluno).
   * Devolve {students, added, removed}.
   */
  static assignStudents(workoutId, studentIds) {
    return request(api.put(`/workouts/${workoutId}/students`, { student_ids: studentIds }));
  }

  /**
   * Duplica o treino (com exercícios e dias). `payload` aceita {name, student_ids}; sem alunos a cópia nasce sem ninguém.
   */
  static duplicate(workoutId, payload = {}) {
    return request(api.post(`/workouts/${workoutId}/duplicate`, payload));
  }
}

export default WorkoutService;
