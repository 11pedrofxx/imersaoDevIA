const pool = require('../config/database');

const FIELDS = 'id, type, title, body, link, read_at, created_at';

class Notification {
  /**
   * @param {number} userId - destinatário
   * @param {{type: string, title: string, body?: string|null, link?: string|null}} data
   */
  static async create(userId, { type, title, body = null, link = null }) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, ?, ?, ?, ?)',
        [userId, type, title, body, link]
      );

      return result.insertId;
    } finally {
      connection.release();
    }
  }

  /**
   * Já existe aviso desse tipo e destino para o usuário nos últimos `days` dias? (evita repetir lembretes)
   */
  static async existsRecent(userId, type, link, days) {
    const [rows] = await pool.execute(
      `SELECT 1 FROM notifications
        WHERE user_id = ? AND type = ? AND link = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) LIMIT 1`,
      [userId, type, link, days]
    );

    return rows.length > 0;
  }

  /**
   * Mais recentes primeiro. `read` indica se foi lida.
   * @returns {Promise<object[]>}
   */
  static async findByUser(userId, limit = 50) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT ${FIELDS} FROM notifications WHERE user_id = ?
         ORDER BY created_at DESC, id DESC LIMIT ${Number(limit) | 0}`,
        [userId]
      );

      return rows.map((row) => ({ ...row, read: row.read_at !== null }));
    } finally {
      connection.release();
    }
  }

  static async countUnread(userId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL',
        [userId]
      );

      return rows[0].count;
    } finally {
      connection.release();
    }
  }

  /**
   * Marca como lida (só se for do usuário). @returns {Promise<boolean>} true se existe e é do usuário
   */
  static async markRead(id, userId) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ?',
        [id, userId]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  static async markAllRead(userId) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL',
        [userId]
      );

      return result.affectedRows;
    } finally {
      connection.release();
    }
  }
}

module.exports = Notification;
