import api from './api';

class AuthService {
  /**
   * Registrar novo Personal Trainer
   * @param {object} data - {email, password, name, specialty}
   * @returns {Promise<object>} Resposta do servidor
   */
  static async registerPersonal(data) {
    try {
      const response = await api.post('/auth/register/personal', data);
      return response.data.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Registrar novo Aluno
   * @param {object} data - {email, password, name}
   * @returns {Promise<object>} Resposta do servidor
   */
  static async registerStudent(data) {
    try {
      const response = await api.post('/auth/register/student', data);
      return response.data.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Login de usuário
   * @param {string} email - Email
   * @param {string} password - Senha
   * @returns {Promise<object>} {user, tokens, ...}
   */
  static async login(email, password) {
    try {
      const response = await api.post('/auth/login', { email, password });
      return response.data.data;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Logout (remover tokens localmente)
   */
  static async logout() {
    try {
      // Chamar endpoint (opcional)
      await api.post('/auth/logout');
    } catch (error) {
      // Mesmo com erro, remover tokens
      console.error('Erro ao fazer logout:', error);
    } finally {
      // Limpar localStorage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }

  /**
   * Mudar senha
   * @param {object} data - {currentPassword, newPassword, confirmPassword}
   * @returns {Promise<boolean>} true se sucesso
   */
  static async changePassword(data) {
    try {
      await api.post('/auth/change-password', data);
      return true;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Solicitar reset de senha
   * @param {string} email - Email
   * @returns {Promise<boolean>} true se enviado
   */
  static async forgotPassword(email) {
    try {
      await api.post('/auth/forgot-password', { email });
      return true;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Resetar senha com token
   * @param {object} data - {token, newPassword, confirmPassword}
   * @returns {Promise<boolean>} true se sucesso
   */
  static async resetPassword(data) {
    try {
      await api.post('/auth/reset-password', data);
      return true;
    } catch (error) {
      throw this._handleError(error);
    }
  }

  /**
   * Obter usuário do localStorage
   * @returns {object|null} Usuário ou null
   */
  static getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  /**
   * Verificar se usuário está autenticado
   * @returns {boolean} true se tem token
   */
  static isAuthenticated() {
    return !!localStorage.getItem('accessToken');
  }

  /**
   * Obter tipo de usuário
   * @returns {string|null} 'personal' ou 'student' ou null
   */
  static getUserType() {
    const user = this.getUser();
    return user?.type || null;
  }

  /**
   * Tratar erros da API
   * @private
   */
  static _handleError(error) {
    if (error.response?.data?.error) {
      return new Error(error.response.data.error);
    }
    if (error.response?.status === 401) {
      return new Error('Não autenticado');
    }
    if (error.response?.status === 403) {
      return new Error('Sem permissão');
    }
    if (error.response?.status === 409) {
      return new Error('Email já registrado');
    }
    if (error.response?.status === 400) {
      return new Error('Dados inválidos');
    }
    return error;
  }
}

export default AuthService;
