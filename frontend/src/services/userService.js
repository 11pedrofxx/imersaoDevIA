import api from './api';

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

class UserService {
  /** Perfil do usuário autenticado */
  static getProfile() {
    return request(api.get('/users/profile'));
  }

  /**
   * Atualiza o perfil.
   * @param {{name?: string, height?: number|null, weight?: number|null, specialty?: string|null}} data
   */
  static updateProfile(data) {
    return request(api.put('/users/profile', data));
  }

  /**
   * Troca a senha.
   * @param {{currentPassword: string, newPassword: string, confirmPassword: string}} data
   */
  static async changePassword(data) {
    try {
      await api.post('/users/change-password', data);
    } catch (error) {
      throw toError(error);
    }
  }
}

export default UserService;
