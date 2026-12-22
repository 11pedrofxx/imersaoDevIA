const pool = require('../config/database');

/**
 * Atribuição de treinos a alunos (tabela workout_students).
 * O aluno só enxerga e executa os treinos atribuídos a ele.
 */
class WorkoutStudent {
  /**
   * O treino está atribuído a este aluno?
   * @param {number} workoutId
   * @param {number} studentId
   * @returns {Promise<boolean>}
   */
  static async exists(workoutId, studentId) {
    const [rows] = await pool.execute(
      'SELECT COUNT(*) AS count FROM workout_students WHERE workout_id = ? AND student_id = ?',
      [workoutId, studentId]
    );

    return rows[0].count > 0;
  }

  /**
   * Alunos que recebem o treino (mais antigos primeiro)
   * @param {number} workoutId
   * @returns {Promise<{student_id: number, name: string, email: string, assigned_at: Date}[]>}
   */
  static async listByWorkout(workoutId) {
    const [rows] = await pool.execute(
      `SELECT ws.student_id, u.name, u.email, ws.assigned_at
         FROM workout_students ws
         JOIN students s ON s.id = ws.student_id
         JOIN users u ON u.id = s.user_id
        WHERE ws.workout_id = ?
        ORDER BY ws.assigned_at ASC, ws.student_id ASC`,
      [workoutId]
    );

    return rows;
  }

  /**
   * Contas (usuários) de alguns alunos, para avisos
   * @param {number[]} studentIds
   * @returns {Promise<{user_id: number, name: string, email: string, email_notifications: number}[]>}
   */
  static async findUsers(studentIds) {
    if (studentIds.length === 0) return [];

    const placeholders = studentIds.map(() => '?').join(', ');
    const [rows] = await pool.execute(
      `SELECT u.id AS user_id, u.name, u.email, u.email_notifications
         FROM students s
         JOIN users u ON u.id = s.user_id
        WHERE s.id IN (${placeholders})`,
      studentIds
    );

    return rows;
  }

  /**
   * Treinos de um personal que estão atribuídos a um aluno (mais recentes primeiro)
   * @returns {Promise<{id: number, name: string, period: string, status: string}[]>}
   */
  static async listWorkoutsOfStudent(personalId, studentId) {
    const [rows] = await pool.execute(
      `SELECT w.id, w.name, w.period, w.status
         FROM workout_students ws
         JOIN workouts w ON w.id = ws.workout_id
        WHERE w.personal_id = ? AND ws.student_id = ?
        ORDER BY w.created_at DESC, w.id DESC`,
      [personalId, studentId]
    );

    return rows;
  }

  /**
   * Define exatamente quais treinos do personal o aluno recebe: inclui os novos e tira os que saíram, numa transação.
   * Só mexe em treinos desse personal.
   * @param {number[]} workoutIds - lista final de treinos do personal para o aluno
   * @returns {Promise<{added: number[], removed: number[]}>}
   */
  static async setWorkoutsForStudent(personalId, studentId, workoutIds) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [current] = await connection.execute(
        `SELECT ws.workout_id FROM workout_students ws
           JOIN workouts w ON w.id = ws.workout_id
          WHERE w.personal_id = ? AND ws.student_id = ?`,
        [personalId, studentId]
      );
      const currentIds = current.map((row) => row.workout_id);
      const added = workoutIds.filter((id) => !currentIds.includes(id));
      const removed = currentIds.filter((id) => !workoutIds.includes(id));

      for (const workoutId of added) {
        await connection.execute('INSERT INTO workout_students (workout_id, student_id) VALUES (?, ?)', [workoutId, studentId]);
      }

      if (removed.length > 0) {
        const placeholders = removed.map(() => '?').join(', ');
        await connection.execute(
          `DELETE FROM workout_students WHERE student_id = ? AND workout_id IN (${placeholders})`,
          [studentId, ...removed]
        );
      }

      await connection.commit();
      return { added, removed };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * Define exatamente quais alunos recebem o treino: inclui os novos e tira os que saíram, numa transação.
   * @param {number} workoutId
   * @param {number[]} studentIds - lista final (sem repetir)
   * @returns {Promise<{added: number[], removed: number[]}>} alunos que entraram e que saíram
   */
  static async setStudents(workoutId, studentIds) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [current] = await connection.execute(
        'SELECT student_id FROM workout_students WHERE workout_id = ?',
        [workoutId]
      );
      const currentIds = current.map((row) => row.student_id);
      const added = studentIds.filter((id) => !currentIds.includes(id));
      const removed = currentIds.filter((id) => !studentIds.includes(id));

      for (const studentId of added) {
        await connection.execute('INSERT INTO workout_students (workout_id, student_id) VALUES (?, ?)', [workoutId, studentId]);
      }

      if (removed.length > 0) {
        const placeholders = removed.map(() => '?').join(', ');
        await connection.execute(
          `DELETE FROM workout_students WHERE workout_id = ? AND student_id IN (${placeholders})`,
          [workoutId, ...removed]
        );
      }

      await connection.commit();
      return { added, removed };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
}

module.exports = WorkoutStudent;
