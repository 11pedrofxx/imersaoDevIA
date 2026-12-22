const pool = require('../config/database');

const SELECT_FIELDS = `id, personal_id, name, period, DATE_FORMAT(reference_month, '%Y-%m') AS reference_month,
  description, status, created_at, updated_at`;

// Campos que podem ser alterados via update()
const ALLOWED_FIELDS = ['name', 'period', 'reference_month', 'description', 'status'];

class Workout {
  /**
   * Criar treino
   * @param {number} personalId - ID do personal dono
   * @param {object} data - {name, period, reference_month ('AAAA-MM-01' ou null), description}
   * @returns {Promise<object>} Treino criado
   */
  static async create(personalId, { name, period, reference_month = null, description = null }) {
    const connection = await pool.getConnection();
    let insertId;

    try {
      const [result] = await connection.execute(
        'INSERT INTO workouts (personal_id, name, period, reference_month, description) VALUES (?, ?, ?, ?, ?)',
        [personalId, name, period, reference_month, description]
      );
      insertId = result.insertId;
    } finally {
      connection.release();
    }

    return Workout.findById(insertId);
  }

  /**
   * Encontrar treino por ID
   * @param {number} id - ID do treino
   * @returns {Promise<object|null>} Treino ou null
   */
  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT ${SELECT_FIELDS} FROM workouts WHERE id = ?`,
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Listar treinos de um personal
   * @param {number} personalId - ID do personal
   * @param {string|null} status - Filtro opcional de status
   * @param {number|null} studentId - Se informado, só os treinos atribuídos a esse aluno
   * @returns {Promise<object[]>} Lista de treinos (mais recentes primeiro)
   */
  static async findByPersonal(personalId, status = null, studentId = null) {
    const connection = await pool.getConnection();

    try {
      // exercise_count, students_count e first_student_name alimentam a tabela do dashboard sem consultas extras
      let sql = `SELECT w.id, w.personal_id, w.name, w.period,
                        DATE_FORMAT(w.reference_month, '%Y-%m') AS reference_month, w.description, w.status,
                        w.created_at, w.updated_at, COUNT(e.id) AS exercise_count,
                        (SELECT COUNT(*) FROM workout_students ws WHERE ws.workout_id = w.id) AS students_count,
                        (SELECT u.name FROM workout_students ws
                           JOIN students s ON s.id = ws.student_id
                           JOIN users u ON u.id = s.user_id
                          WHERE ws.workout_id = w.id
                          ORDER BY ws.assigned_at ASC, ws.student_id ASC LIMIT 1) AS first_student_name
                   FROM workouts w
                   LEFT JOIN exercises e ON e.workout_id = w.id`;
      const params = [];

      if (studentId !== null) {
        sql += ' JOIN workout_students mine ON mine.workout_id = w.id AND mine.student_id = ?';
        params.push(studentId);
      }

      sql += ' WHERE w.personal_id = ?';
      params.push(personalId);

      if (status) {
        sql += ' AND w.status = ?';
        params.push(status);
      }

      sql += ' GROUP BY w.id ORDER BY w.created_at DESC, w.id DESC';

      const [rows] = await connection.execute(sql, params);
      return rows.map((row) => ({ ...row, students_count: Number(row.students_count) }));
    } finally {
      connection.release();
    }
  }

  /**
   * Duplicar treino: cria uma cópia ativa e sem alunos, com os mesmos exercícios, dias, séries e cardio.
   * Tudo numa transação: ou a cópia inteira entra, ou nada.
   * @param {number} workoutId - treino de origem
   * @param {string} name - nome da cópia
   * @returns {Promise<object>} treino criado
   */
  static async duplicate(workoutId, name) {
    const connection = await pool.getConnection();
    let newId;

    try {
      await connection.beginTransaction();

      const [created] = await connection.execute(
        `INSERT INTO workouts (personal_id, name, period, reference_month, description, status)
         SELECT personal_id, ?, period, reference_month, description, 'active' FROM workouts WHERE id = ?`,
        [name, workoutId]
      );
      newId = created.insertId;

      await connection.execute(
        `INSERT INTO exercises
           (workout_id, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
            intensity, target_hr, cardio_moment, notes, day_index, \`order\`)
         SELECT ?, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
                intensity, target_hr, cardio_moment, notes, day_index, \`order\`
           FROM exercises WHERE workout_id = ? ORDER BY \`order\` ASC, id ASC`,
        [newId, workoutId]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    return Workout.findById(newId);
  }

  /**
   * Atualizar treino
   * @param {number} id - ID do treino
   * @param {object} updates - Campos a atualizar
   * @returns {Promise<boolean>} true se atualizado
   */
  static async update(id, updates) {
    const connection = await pool.getConnection();

    try {
      const fields = Object.keys(updates).filter(k => ALLOWED_FIELDS.includes(k));

      if (fields.length === 0) {
        return false;
      }

      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const values = fields.map(f => updates[f]);

      const [result] = await connection.execute(
        `UPDATE workouts SET ${setClause}, updated_at = NOW() WHERE id = ?`,
        [...values, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Deletar treino (exercícios são removidos em cascata pelo banco)
   * @param {number} id - ID do treino
   * @returns {Promise<boolean>} true se deletado
   */
  static async delete(id) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute('DELETE FROM workouts WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = Workout;
