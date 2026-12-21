const pool = require('../config/database');

// Datas em UTC (UTC_TIMESTAMP) para a validade não depender do fuso do servidor de banco
class PasswordResetToken {
  /**
   * Guarda o hash de um token novo, válido por `minutes` minutos.
   */
  static async create(userId, tokenHash, minutes) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE))`,
        [userId, tokenHash, minutes]
      );
    } finally {
      connection.release();
    }
  }

  /**
   * Token ainda utilizável (não usado e não expirado), ou null.
   * @returns {Promise<{id: number, user_id: number}|null>}
   */
  static async findValid(tokenHash) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT id, user_id FROM password_reset_tokens
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()`,
        [tokenHash]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Invalida todos os tokens ainda abertos do usuário (pedido novo ou senha trocada).
   */
  static async invalidateForUser(userId) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL',
        [userId]
      );
    } finally {
      connection.release();
    }
  }
}

module.exports = PasswordResetToken;
