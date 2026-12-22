const pool = require('../config/database');

class PersonalStudent {
  /**
   * Vincular aluno a personal
   * @param {number} personalId - ID do personal
   * @param {number} studentId - ID do aluno
   * @param {string} codeUsed - Código usado na vinculação
   * @returns {Promise<object>} Vínculo criado
   */
  static async create(personalId, studentId, codeUsed) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'INSERT INTO personal_student (personal_id, student_id, code_used) VALUES (?, ?, ?)',
        [personalId, studentId, codeUsed]
      );

      return { personal_id: personalId, student_id: studentId, code_used: codeUsed, linked_at: new Date() };
    } finally {
      connection.release();
    }
  }

  /**
   * Verificar se o vínculo existe
   * @param {number} personalId
   * @param {number} studentId
   * @returns {Promise<boolean>}
   */
  static async exists(personalId, studentId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS count FROM personal_student WHERE personal_id = ? AND student_id = ?',
        [personalId, studentId]
      );

      return rows[0].count > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Remover vínculo
   * @param {number} personalId
   * @param {number} studentId
   * @returns {Promise<boolean>} true se removido
   */
  static async delete(personalId, studentId) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'DELETE FROM personal_student WHERE personal_id = ? AND student_id = ?',
        [personalId, studentId]
      );

      // Sem vínculo, o aluno deixa de receber os treinos desse personal (o histórico de execuções fica)
      if (result.affectedRows > 0) {
        await connection.execute(
          `DELETE ws FROM workout_students ws
             JOIN workouts w ON w.id = ws.workout_id
            WHERE w.personal_id = ? AND ws.student_id = ?`,
          [personalId, studentId]
        );
      }

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Alunos vinculados a um personal
   * @param {number} personalId
   * @returns {Promise<object[]>}
   */
  static async findByPersonal(personalId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT s.id AS student_id, u.name, u.email, ps.code_used, ps.linked_at
         FROM personal_student ps
         JOIN students s ON s.id = ps.student_id
         JOIN users u ON u.id = s.user_id
         WHERE ps.personal_id = ?
         ORDER BY ps.linked_at DESC`,
        [personalId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Quantos alunos vieram de cada código (code_used) do personal
   * @param {number} personalId
   * @returns {Promise<{code_used: string, total: number}[]>}
   */
  static async countByCode(personalId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT code_used, COUNT(*) AS total FROM personal_student WHERE personal_id = ? GROUP BY code_used',
        [personalId]
      );

      return rows.map((row) => ({ code_used: row.code_used, total: Number(row.total) }));
    } finally {
      connection.release();
    }
  }

  /**
   * Contas (usuários) dos alunos vinculados a um personal, para avisos
   * @param {number} personalId
   * @returns {Promise<{user_id: number, name: string, email: string, email_notifications: number}[]>}
   */
  static async findStudentUsers(personalId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT u.id AS user_id, u.name, u.email, u.email_notifications
         FROM personal_student ps
         JOIN students s ON s.id = ps.student_id
         JOIN users u ON u.id = s.user_id
         WHERE ps.personal_id = ?`,
        [personalId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Personals vinculados a um aluno
   * @param {number} studentId
   * @returns {Promise<object[]>}
   */
  static async findByStudent(studentId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT p.id AS personal_id, u.name, p.specialty, ps.code_used, ps.linked_at
         FROM personal_student ps
         JOIN personals p ON p.id = ps.personal_id
         JOIN users u ON u.id = p.user_id
         WHERE ps.student_id = ?
         ORDER BY ps.linked_at DESC`,
        [studentId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = PersonalStudent;
