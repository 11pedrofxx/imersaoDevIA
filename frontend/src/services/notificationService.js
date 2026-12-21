import api from './api';

function toError(error) {
  return new Error(error.response?.data?.error || 'Não foi possível concluir a ação. Tente novamente.');
}

async function request(promise) {
  try {
    const response = await promise;
    return response.data.data;
  } catch (error) {
    throw toError(error);
  }
}

class NotificationService {
  /** Notificações (mais recentes primeiro) e total de não lidas: { items, unread_count } */
  static list() {
    return request(api.get('/notifications'));
  }

  /** Só o total de não lidas (usado pelo sino). */
  static async unreadCount() {
    const data = await request(api.get('/notifications/unread-count'));
    return data.unread_count;
  }

  static markRead(id) {
    return request(api.post(`/notifications/${id}/read`));
  }

  static markAllRead() {
    return request(api.post('/notifications/read-all'));
  }
}

export default NotificationService;
