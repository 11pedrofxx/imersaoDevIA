const NotificationService = require('../services/notificationService');
const { parseId } = require('../validators/validate');

class NotificationController {
  /**
   * GET /api/notifications
   */
  static async list(req, res, next) {
    try {
      const data = await NotificationService.list(req.user.userId);
      res.json({ message: 'Notificações listadas', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/notifications/unread-count
   * Só o total de não lidas (o sino consulta isso com frequência)
   */
  static async unreadCount(req, res, next) {
    try {
      const count = await NotificationService.countUnread(req.user.userId);
      res.json({ message: 'Contagem de não lidas', data: { unread_count: count } });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/notifications/:id/read
   */
  static async markRead(req, res, next) {
    try {
      const id = parseId(req.params.id, 'ID da notificação');
      await NotificationService.markRead(id, req.user.userId);
      res.json({ message: 'Notificação marcada como lida' });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/notifications/read-all
   */
  static async markAllRead(req, res, next) {
    try {
      const updated = await NotificationService.markAllRead(req.user.userId);
      res.json({ message: 'Notificações marcadas como lidas', data: { updated } });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = NotificationController;
