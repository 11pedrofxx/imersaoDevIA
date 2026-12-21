const pool = require('../config/database');

// `order` é palavra reservada no MySQL: sempre entre crases
const SELECT_FIELDS = 'id, workout_id, name, min_series, min_reps, notes, `order`, created_at';

// Campos que podem ser alterados via update()
const ALLOWED_FIELDS = ['name', 'min_series', 'min_reps', 'notes', 'order'];

class Exercise {
  /**
   * Criar exercício
   * @param {number} workoutId - ID do treino
   * @param {object} data - {name, min_series, min_reps, notes, order}
   * @returns {Promise<object>} Exercício criado
   */
  static async create(workoutId, { name, min_series, min_reps, notes = null, order }) {
    const connection = await pool.getConnection();
    let insertId;

    try {
      const [result] = await connection.execute(
        'INSERT INTO exercises (workout_id, name, min_series, min_reps, notes, `order`) VALUES (?, ?, ?, ?, ?, ?)',
        [workoutId, name, min_series, min_reps, notes, order]
      );
      insertId = result.insertId;
    } finally {
      connection.release();
    }

    return Exercise.findById(insertId);
  }

  /**
   * Encontrar exercício por ID, incluindo o personal dono (via treino)
   * @param {number} id - ID do exercício
   * @returns {Promise<object|null>} Exercício (com personal_id) ou null
   */
  static async findById(id) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT e.id, e.workout_id, e.name, e.min_series, e.min_reps, e.notes,
                e.\`order\`, e.created_at, w.personal_id
           FROM exercises e
           JOIN workouts w ON w.id = e.workout_id
          WHERE e.id = ?`,
        [id]
      );

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Listar exercícios de um treino, na ordem de execução
   * @param {number} workoutId - ID do treino
   * @returns {Promise<object[]>}
   */
  static async findByWorkout(workoutId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT ${SELECT_FIELDS} FROM exercises WHERE workout_id = ? ORDER BY \`order\` ASC, id ASC`,
        [workoutId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Próxima posição livre no fim do treino
   * @param {number} workoutId - ID do treino
   * @returns {Promise<number>}
   */
  static async getNextOrder(workoutId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COALESCE(MAX(`order`), 0) + 1 AS next_order FROM exercises WHERE workout_id = ?',
        [workoutId]
      );

      return rows[0].next_order;
    } finally {
      connection.release();
    }
  }

  /**
   * Verificar se uma posição já está ocupada dentro do treino
   * @param {number} workoutId - ID do treino
   * @param {number} order - Posição a verificar
   * @param {number|null} excludeId - Exercício a ignorar (em edições)
   * @returns {Promise<boolean>}
   */
  static async orderTaken(workoutId, order, excludeId = null) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS count FROM exercises WHERE workout_id = ? AND `order` = ? AND id <> ?',
        [workoutId, order, excludeId ?? 0]
      );

      return rows[0].count > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Atualizar exercício
   * @param {number} id - ID do exercício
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

      // Nomes de coluna vêm da allowlist acima, então é seguro montar o SQL
      const setClause = fields.map(f => `\`${f}\` = ?`).join(', ');
      const values = fields.map(f => updates[f]);

      const [result] = await connection.execute(
        `UPDATE exercises SET ${setClause} WHERE id = ?`,
        [...values, id]
      );

      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Deletar exercício
   * @param {number} id - ID do exercício
   * @returns {Promise<boolean>} true se deletado
   */
  static async delete(id) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute('DELETE FROM exercises WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = Exercise;
