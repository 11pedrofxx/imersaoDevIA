const pool = require('../config/database');

class PersonalCode {
  /**
   * Registrar um código no histórico do personal
   * @param {number} personalId - ID do personal
   * @param {string} code - Código gerado
   * @returns {Promise<object>} Registro criado
   */
  static async create(personalId, code) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO personal_codes (personal_id, code) VALUES (?, ?)',
        [personalId, code]
      );

      return { id: result.insertId, personal_id: personalId, code, created_at: new Date() };
    } finally {
      connection.release();
    }
  }

  /**
   * Verificar se um código já foi usado (ativo ou histórico)
   * @param {string} code - Código a verificar
   * @returns {Promise<boolean>} true se já existe
   */
  static async codeExists(code) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS count FROM personal_codes WHERE code = ?',
        [code]
      );

      return rows[0].count > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Listar histórico de códigos do personal (mais recente primeiro)
   * @param {number} personalId - ID do personal
   * @returns {Promise<object[]>} Códigos
   */
  static async findByPersonal(personalId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, code, created_at FROM personal_codes WHERE personal_id = ? ORDER BY created_at DESC, id DESC',
        [personalId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = PersonalCode;
