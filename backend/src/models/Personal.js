const pool = require('../config/database');

class Personal {
  /**
   * Criar novo personal
   * @param {number} userId - ID do usuário
   * @param {string} code - Código único
   * @param {string} specialty - Especialidade (opcional)
   * @returns {Promise<object>} Personal criado
   */
  static async create(userId, code, specialty = null) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO personals (user_id, code, specialty) VALUES (?, ?, ?)',
        [userId, code, specialty]
      );

      return {
        id: result.insertId,
        user_id: userId,
        code,
        specialty,
        created_at: new Date(),
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar personal por ID
   * @param {number} id - ID do personal
   * @returns {Promise<object|null>} Personal encontrado ou null
   */
  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, user_id, code, specialty, created_at, updated_at FROM personals WHERE id = ?',
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar personal por user_id
   * @param {number} userId - ID do usuário
   * @returns {Promise<object|null>} Personal encontrado ou null
   */
  static async findByUserId(userId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, user_id, code, specialty, created_at, updated_at FROM personals WHERE user_id = ?',
        [userId]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar personal por código
   * @param {string} code - Código do personal
   * @returns {Promise<object|null>} Personal encontrado ou null
   */
  static async findByCode(code) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, user_id, code, specialty, created_at, updated_at FROM personals WHERE code = ?',
        [code]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Verificar se código já existe
   * @param {string} code - Código a verificar
   * @returns {Promise<boolean>} true se existe
   */
  static async codeExists(code) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) as count FROM personals WHERE code = ?',
        [code]
      );

      return rows[0].count > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Atualizar dados do personal
   * @param {number} id - ID do personal
   * @param {object} updates - Campos a atualizar {specialty, ...}
   * @returns {Promise<boolean>} true se atualizado
   */
  static async update(id, updates) {
    const connection = await pool.getConnection();

    try {
      const allowedFields = ['specialty'];
      const fields = Object.keys(updates).filter(k => allowedFields.includes(k));

      if (fields.length === 0) {
        return false;
      }

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const values = fields.map(f => updates[f]);

      const [result] = await connection.execute(
        `UPDATE personals SET ${setClause}, updated_at = NOW() WHERE id = ?`,
        [...values, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Gerar novo código para personal
   * Mantém o código antigo para alunos já vinculados
   * @param {number} id - ID do personal
   * @param {string} newCode - Novo código
   * @returns {Promise<boolean>} true se atualizado
   */
  static async generateNewCode(id, newCode) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE personals SET code = ?, updated_at = NOW() WHERE id = ?',
        [newCode, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Deletar personal
   * @param {number} id - ID do personal
   * @returns {Promise<boolean>} true se deletado
   */
  static async delete(id) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'DELETE FROM personals WHERE id = ?',
        [id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = Personal;
