const pool = require('../config/database');

/** Histórico de modificações do aluno na visão do personal (vínculo e anotações). */
class StudentHistory {
  static async add(personalId, studentId, type, detail = null) {
    await pool.execute(
      'INSERT INTO student_history (personal_id, student_id, type, detail) VALUES (?, ?, ?, ?)',
      [personalId, studentId, type, detail ? String(detail).slice(0, 255) : null]
    );
  }

  static async list(personalId, studentId, limit = 100) {
    const [rows] = await pool.query(
      'SELECT id, type, detail, created_at FROM student_history WHERE personal_id = ? AND student_id = ? ORDER BY created_at DESC, id DESC LIMIT ?',
      [personalId, studentId, limit]
    );
    return rows;
  }
}

module.exports = StudentHistory;
