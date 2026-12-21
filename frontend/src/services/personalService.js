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

class PersonalService {
  /**
   * Códigos do personal logado: o ativo, todos os criados (com quantos alunos entraram por cada um)
   * e os totais de alunos (fase "Códigos do personal").
   */
  static getMyCode() {
    return request(api.get('/personals/my-code'));
  }

  /**
   * Gera um novo código. O anterior deixa de aceitar novos alunos, mas ninguém é desvinculado.
   */
  static generateCode() {
    return request(api.post('/personals/generate-code'));
  }

  /**
   * Dados do personal dono do código ativo (aluno)
   * @param {string} code
   */
  static lookup(code) {
    return request(api.get(`/personals/lookup/${encodeURIComponent(code)}`));
  }

  /**
   * Personals vinculados ao aluno logado
   */
  static listMyPersonals() {
    return request(api.get('/students/my-personals'));
  }

  /**
   * Aluno desvincula-se de um personal
   * @param {number} personalId
   */
  static unlink(personalId) {
    return request(api.post(`/personals/unlink-student/${personalId}`));
  }

  /**
   * Vincular o aluno logado ao personal pelo código (aluno)
   * @param {string} code
   */
  static linkStudent(code) {
    return request(api.post('/personals/link-student', { code }));
  }
}

export default PersonalService;
