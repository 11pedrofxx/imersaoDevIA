import api from './api';

class CatalogService {
  /**
   * Biblioteca de exercícios: [{id, name, main_group, subgroup, type}]
   */
  static async list() {
    try {
      const response = await api.get('/exercise-catalog');
      return response.data.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Não foi possível carregar a biblioteca de exercícios.');
    }
  }
}

export default CatalogService;
