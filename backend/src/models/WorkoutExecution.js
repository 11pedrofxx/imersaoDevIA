const pool = require('../config/database');

class WorkoutExecution {
  /**
   * Iniciar execução (duration NULL = em andamento)
   * @param {number|null} dayIndex - dia do calendário executado (null = treino sem calendário)
   */
  static async create(studentId, workoutId, dayIndex = null) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'INSERT INTO workout_executions (student_id, workout_id, day_index, executed_at) VALUES (?, ?, ?, NOW())',
        [studentId, workoutId, dayIndex]
      );

      return WorkoutExecution.findById(result.insertId);
    } finally {
      connection.release();
    }
  }

  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, student_id, workout_id, day_index, executed_at, duration FROM workout_executions WHERE id = ?',
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Execução em andamento do aluno para o treino e o dia (para continuar de onde parou)
   * @param {number|null} dayIndex - compara com NULL-safe (<=>): sem dia só retoma execução sem dia
   */
  static async findOpen(studentId, workoutId, dayIndex = null) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT id, student_id, workout_id, day_index, executed_at, duration
         FROM workout_executions
         WHERE student_id = ? AND workout_id = ? AND day_index <=> ? AND duration IS NULL
         ORDER BY executed_at DESC, id DESC
         LIMIT 1`,
        [studentId, workoutId, dayIndex]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Finalizar: grava a duração em segundos
   */
  static async finish(id) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE workout_executions SET duration = TIMESTAMPDIFF(SECOND, executed_at, NOW()) WHERE id = ? AND duration IS NULL',
        [id]
      );

      return WorkoutExecution.findById(id);
    } finally {
      connection.release();
    }
  }

  /**
   * Histórico de execuções finalizadas do aluno (mais recentes primeiro)
   */
  static async findFinishedByStudent(studentId, limit = 50) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT e.id, e.workout_id, w.name AS workout_name, w.period AS workout_period, e.day_index,
                e.executed_at, e.duration,
                COUNT(DISTINCT er.exercise_id) AS exercises_done
         FROM workout_executions e
         JOIN workouts w ON w.id = e.workout_id
         LEFT JOIN exercise_records er ON er.execution_id = e.id
         WHERE e.student_id = ? AND e.duration IS NOT NULL
         GROUP BY e.id, e.workout_id, w.name, w.period, e.day_index, e.executed_at, e.duration
         ORDER BY e.executed_at DESC, e.id DESC
         LIMIT ${Number(limit) | 0}`,
        [studentId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = WorkoutExecution;
