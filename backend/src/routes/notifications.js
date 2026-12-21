const express = require('express');
const NotificationController = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Personal e aluno têm as próprias notificações
router.use(verifyToken);

/**
 * GET /api/notifications
 * Notificações do usuário (mais recentes primeiro) e total de não lidas
 */
router.get('/', NotificationController.list);

/**
 * GET /api/notifications/unread-count
 * Total de não lidas
 */
router.get('/unread-count', NotificationController.unreadCount);

/**
 * POST /api/notifications/read-all
 * Marca todas como lidas (declarada antes de /:id/read)
 */
router.post('/read-all', NotificationController.markAllRead);

/**
 * POST /api/notifications/:id/read
 * Marca uma como lida
 */
router.post('/:id/read', NotificationController.markRead);

module.exports = router;
