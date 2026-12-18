const pool = require('../config/database');

class Student {
  /**
   * Criar novo aluno
   * @param {number} userId - ID do usuário
   * @param {number} height - Altura (opcional)
   * @param {number} weight - Peso (opcional)
   * @returns {Promise<object>} Aluno criado
   */
  static async create(userId, height = null, weight = null) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO students (user_id, height, weight) VALUES (?, ?, ?)',
        [userId, height, weight]
      );

      return {
        id: result.insertId,
        user_id: userId,
        height,
        weight,
        created_at: new Date(),
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar aluno por ID
   * @param {number} id - ID do aluno
   * @returns {Promise<object|null>} Aluno encontrado ou null
   */
  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, user_id, height, weight, created_at, updated_at FROM students WHERE id = ?',
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Encontrar aluno por user_id
   * @param {number} userId - ID do usuário
   * @returns {Promise<object|null>} Aluno encontrado ou null
   */
  static async findByUserId(userId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, user_id, height, weight, created_at, updated_at FROM students WHERE user_id = ?',
        [userId]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Atualizar dados do aluno
   * @param {number} id - ID do aluno
   * @param {object} updates - Campos a atualizar {height, weight, ...}
   * @returns {Promise<boolean>} true se atualizado
   */
  static async update(id, updates) {
    const connection = await pool.getConnection();

    try {
      const allowedFields = ['height', 'weight'];
      const fields = Object.keys(updates).filter(k => allowedFields.includes(k));

      if (fields.length === 0) {
        return false;
      }

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const values = fields.map(f => updates[f]);

      const [result] = await connection.execute(
        `UPDATE students SET ${setClause}, updated_at = NOW() WHERE id = ?`,
        [...values, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Deletar aluno
   * @param {number} id - ID do aluno
   * @returns {Promise<boolean>} true se deletado
   */
  static async delete(id) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'DELETE FROM students WHERE id = ?',
        [id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = Student;
