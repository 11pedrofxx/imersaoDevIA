const pool = require('../config/database');

class ExerciseRecord {
  /**
   * Registrar a execução de um exercício dentro de uma execução
   */
  static async create(executionId, exerciseId, data) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO exercise_records (execution_id, exercise_id, series_done, reps_done, `load`, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [executionId, exerciseId, data.series_done, data.reps_done, data.load ?? null, data.notes ?? null]
      );

      return { id: result.insertId, execution_id: executionId, exercise_id: exerciseId, ...data };
    } finally {
      connection.release();
    }
  }

  /**
   * Registros de uma execução
   */
  static async findByExecution(executionId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT id, exercise_id, series_done, reps_done, \`load\`, notes, created_at
         FROM exercise_records WHERE execution_id = ? ORDER BY created_at ASC, id ASC`,
        [executionId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Últimas tentativas do aluno em um exercício (mais recentes primeiro)
   */
  static async findAttempts(studentId, exerciseId, limit = 10) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT er.id, er.execution_id, e.executed_at, er.series_done, er.reps_done, er.\`load\`, er.created_at
         FROM exercise_records er
         JOIN workout_executions e ON e.id = er.execution_id
         WHERE e.student_id = ? AND er.exercise_id = ?
         ORDER BY er.created_at DESC, er.id DESC
         LIMIT ${Number(limit) | 0}`,
        [studentId, exerciseId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = ExerciseRecord;
