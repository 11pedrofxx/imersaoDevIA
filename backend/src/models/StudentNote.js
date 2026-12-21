const pool = require('../config/database');

/** Anotações privadas do personal sobre um aluno (o aluno nunca as vê). */
class StudentNote {
  static async create(personalId, studentId, body) {
    const [result] = await pool.execute(
      'INSERT INTO student_notes (personal_id, student_id, body) VALUES (?, ?, ?)',
      [personalId, studentId, body]
    );
    return StudentNote.findOwned(result.insertId, personalId, studentId);
  }

  static async findOwned(id, personalId, studentId) {
    const [rows] = await pool.execute(
      'SELECT id, body, created_at, updated_at FROM student_notes WHERE id = ? AND personal_id = ? AND student_id = ?',
      [id, personalId, studentId]
    );
    return rows[0] ?? null;
  }

  static async list(personalId, studentId) {
    const [rows] = await pool.execute(
      'SELECT id, body, created_at, updated_at FROM student_notes WHERE personal_id = ? AND student_id = ? ORDER BY created_at DESC, id DESC',
      [personalId, studentId]
    );
    return rows;
  }

  static async update(id, body) {
    const [result] = await pool.execute('UPDATE student_notes SET body = ? WHERE id = ?', [body, id]);
    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM student_notes WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = StudentNote;
