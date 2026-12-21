import api from './api';

/**
 * Converte erro do Axios em Error com a mensagem da API.
 */
function toError(error) {
  const message =
    error.response?.data?.error || 'Não foi possível concluir a ação. Tente novamente.';
  return new Error(message);
}

async function request(promise) {
  try {
    const response = await promise;
    return response.data.data;
  } catch (error) {
    throw toError(error);
  }
}

class ExecutionService {
  /**
   * Meta sugerida e séries anteriores de cada exercício do treino (fase 2.4).
   * @returns {Promise<{exercise_id: number, suggestion: object|null, last_sets: {load: number|null, reps: number}[]}[]>}
   */
  static suggestions(workoutId) {
    return request(api.get(`/executions/suggestions/${workoutId}`));
  }

  /**
   * Inicia (ou retoma) a execução de um treino ativo.
   * @param {number|string} workoutId
   * @param {number} [day] - dia do calendário (obrigatório em treino com calendário)
   * @returns {Promise<{execution: object, exercises: object[], resumed: boolean}>}
   */
  static start(workoutId, day) {
    return request(api.post(`/workouts/${workoutId}/execute`, day ? { day } : undefined));
  }

  /**
   * Registra uma série feita.
   * @param {number} executionId
   * @param {{exercise_id: number, series_done: number, reps_done: number, load: number|null}} data
   */
  static recordSet(executionId, data) {
    return request(api.post(`/executions/${executionId}/record`, data));
  }

  /**
   * Finaliza a execução e devolve o resumo com os mínimos.
   */
  static finish(executionId) {
    return request(api.post(`/executions/${executionId}/finish`));
  }

  /**
   * Histórico de execuções finalizadas
   */
  static history() {
    return request(api.get('/executions/history'));
  }
}

class RecordService {
  /** Records do aluno (melhor carga/reps por exercício) */
  static list() {
    return request(api.get('/records'));
  }

  /** Record de um exercício com as últimas 10 tentativas */
  static details(exerciseId) {
    return request(api.get(`/records/${exerciseId}`));
  }
}

export { ExecutionService, RecordService };
export default ExecutionService;
