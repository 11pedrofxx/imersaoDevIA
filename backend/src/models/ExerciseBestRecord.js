const pool = require('../config/database');

class ExerciseBestRecord {
  static async find(studentId, exerciseId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT student_id, exercise_id, best_reps, best_load, record_date FROM exercise_best_records WHERE student_id = ? AND exercise_id = ?',
        [studentId, exerciseId]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Grava ou substitui o record do aluno no exercício
   */
  static async upsert(studentId, exerciseId, bestReps, bestLoad) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        `INSERT INTO exercise_best_records (student_id, exercise_id, best_reps, best_load, record_date)
         VALUES (?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE best_reps = VALUES(best_reps), best_load = VALUES(best_load), record_date = NOW()`,
        [studentId, exerciseId, bestReps, bestLoad]
      );
    } finally {
      connection.release();
    }
  }

  /**
   * Records do aluno com exercício, treino, personal que prescreveu
   */
  static async findByStudent(studentId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT b.exercise_id, ex.name AS exercise_name, b.best_load, b.best_reps, b.record_date,
                u.name AS personal_name
         FROM exercise_best_records b
         JOIN exercises ex ON ex.id = b.exercise_id
         JOIN workouts w ON w.id = ex.workout_id
         JOIN personals p ON p.id = w.personal_id
         JOIN users u ON u.id = p.user_id
         WHERE b.student_id = ?
         ORDER BY b.record_date DESC`,
        [studentId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = ExerciseBestRecord;
