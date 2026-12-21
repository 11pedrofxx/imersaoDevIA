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
   * @returns {Promise<object[]>} Lista de treinos (mais recentes primeiro)
   */
  static async findByPersonal(personalId, status = null) {
    const connection = await pool.getConnection();

    try {
      // exercise_count alimenta o card do dashboard sem uma consulta extra por treino
      let sql = `SELECT w.id, w.personal_id, w.name, w.period,
                        DATE_FORMAT(w.reference_month, '%Y-%m') AS reference_month, w.description, w.status,
                        w.created_at, w.updated_at, COUNT(e.id) AS exercise_count
                   FROM workouts w
                   LEFT JOIN exercises e ON e.workout_id = w.id
                  WHERE w.personal_id = ?`;
      const params = [personalId];

      if (status) {
        sql += ' AND w.status = ?';
        params.push(status);
      }

      sql += ' GROUP BY w.id ORDER BY w.created_at DESC, w.id DESC';

      const [rows] = await connection.execute(sql, params);
      return rows;
    } finally {
      connection.release();
    }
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
