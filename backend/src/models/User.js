const pool = require('../config/database');

class User {
  /**
   * Criar novo usuário
   * @param {string} email - Email do usuário
   * @param {string} passwordHash - Hash da senha
   * @param {string} name - Nome do usuário
   * @param {string} type - Tipo (personal ou student)
   * @returns {Promise<object>} Usuário criado com id
   */
  static async create(email, passwordHash, name, type) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO users (email, password_hash, name, type) VALUES (?, ?, ?, ?)',
        [email, passwordHash, name, type]
      );

      return {
        id: result.insertId,
        email,
        name,
        type,
        created_at: new Date(),
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar usuário por email
   * @param {string} email - Email a buscar
   * @returns {Promise<object|null>} Usuário encontrado ou null
   */
  static async findByEmail(email) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, email, password_hash, name, type, created_at, updated_at FROM users WHERE email = ?',
        [email]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar usuário por ID
   * @param {number} id - ID do usuário
   * @returns {Promise<object|null>} Usuário encontrado ou null
   */
  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, email, name, type, email_notifications, created_at, updated_at FROM users WHERE id = ?',
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Atualizar dados do usuário
   * @param {number} id - ID do usuário
   * @param {object} updates - Campos a atualizar {name, ...}
   * @returns {Promise<boolean>} true se atualizado
   */
  static async update(id, updates) {
    const connection = await pool.getConnection();

    try {
      const allowedFields = ['name', 'email_notifications'];
      const fields = Object.keys(updates).filter(k => allowedFields.includes(k));

      if (fields.length === 0) {
        return false;
      }

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const values = fields.map(f => updates[f]);

      const [result] = await connection.execute(
        `UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = ?`,
        [...values, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Mudar senha do usuário
   * @param {number} id - ID do usuário
   * @param {string} newPasswordHash - Novo hash de senha
   * @returns {Promise<boolean>} true se atualizado
   */
  static async updatePassword(id, newPasswordHash) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
        [newPasswordHash, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Deletar usuário
   * @param {number} id - ID do usuário
   * @returns {Promise<boolean>} true se deletado
   */
  static async delete(id) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'DELETE FROM users WHERE id = ?',
        [id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Verificar se email já existe
   * @param {string} email - Email a verificar
   * @returns {Promise<boolean>} true se existe
   */
  static async emailExists(email) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) as count FROM users WHERE email = ?',
        [email]
      );

      return rows[0].count > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = User;
