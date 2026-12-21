const Notification = require('../models/Notification');
const { NotFoundError } = require('../utils/errors');

class NotificationService {
  /**
   * Cria uma notificação sem nunca falhar a ação que a gerou (só registra o erro).
   * @returns {Promise<boolean>} true se criou
   */
  static async notify(userId, data) {
    try {
      await Notification.create(userId, data);
      return true;
    } catch (err) {
      console.error('❌ Falha ao criar notificação:', err.message);
      return false;
    }
  }

  /** Lista do usuário (mais recentes primeiro) com o total de não lidas. */
  static async list(userId) {
    const [items, unread] = await Promise.all([
      Notification.findByUser(userId),
      Notification.countUnread(userId),
    ]);

    return { items, unread_count: unread };
  }

  static async countUnread(userId) {
    return Notification.countUnread(userId);
  }

  /** Marca uma como lida; de outro usuário ou inexistente → 404. */
  static async markRead(id, userId) {
    if (!(await Notification.markRead(id, userId))) {
      throw new NotFoundError('Notificação não encontrada');
    }
  }

  static async markAllRead(userId) {
    return Notification.markAllRead(userId);
  }
}

module.exports = NotificationService;
