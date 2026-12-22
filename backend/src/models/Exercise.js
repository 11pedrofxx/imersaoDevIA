const pool = require('../config/database');

// `order` é palavra reservada no MySQL: sempre entre crases
const SELECT_FIELDS = `id, workout_id, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
  intensity, target_hr, cardio_moment, notes, day_index, \`order\`, created_at`;

// Campos que podem ser alterados via update()
const ALLOWED_FIELDS = [
  'name', 'min_series', 'min_reps', 'progression_step', 'notes', 'order',
  'duration_min', 'distance_km', 'intensity', 'target_hr', 'cardio_moment', 'day_index',
];

/** DECIMAL chega do MySQL como string: devolve número (ou null) para a API. */
function normalize(row) {
  if (!row) return row;
  return {
    ...row,
    distance_km: row.distance_km === null ? null : Number(row.distance_km),
    progression_step: row.progression_step === null || row.progression_step === undefined ? null : Number(row.progression_step),
  };
}

class Exercise {
  /**
   * Criar exercício (musculação ou cardio)
   * @param {number} workoutId - ID do treino
   * @param {object} data - {name, type, min_series, min_reps, duration_min, distance_km,
   *                         intensity, target_hr, cardio_moment, notes, day_index, order}
   * @returns {Promise<object>} Exercício criado
   */
  static async create(workoutId, data) {
    const {
      name, type = 'strength', min_series = null, min_reps = null, progression_step = null, duration_min = null,
      distance_km = null, intensity = null, target_hr = null, cardio_moment = null,
      notes = null, day_index = null, order,
    } = data;
    const connection = await pool.getConnection();
    let insertId;

    try {
      const [result] = await connection.execute(
        `INSERT INTO exercises
           (workout_id, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
            intensity, target_hr, cardio_moment, notes, day_index, \`order\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [workoutId, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
          intensity, target_hr, cardio_moment, notes, day_index, order]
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
        `SELECT e.id, e.workout_id, e.name, e.type, e.min_series, e.min_reps, e.progression_step, e.duration_min,
                e.distance_km, e.intensity, e.target_hr, e.cardio_moment, e.notes, e.day_index,
                e.\`order\`, e.created_at, w.personal_id, w.period AS workout_period,
                DATE_FORMAT(w.reference_month, '%Y-%m') AS reference_month
           FROM exercises e
           JOIN workouts w ON w.id = e.workout_id
          WHERE e.id = ?`,
        [id]
      );

      return rows.length > 0 ? normalize(rows[0]) : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Listar exercícios de um treino, na ordem de execução
   * @param {number} workoutId - ID do treino
   * @param {{type?: 'strength'|'cardio', day?: number}} [options] - filtra por tipo e/ou dia do calendário
   * @returns {Promise<object[]>}
   */
  static async findByWorkout(workoutId, { type, day } = {}) {
    const connection = await pool.getConnection();

    try {
      const params = [workoutId];
      let filter = '';

      if (type) {
        filter += ' AND type = ?';
        params.push(type);
      }

      if (day !== undefined && day !== null) {
        filter += ' AND day_index = ?';
        params.push(day);
      }

      const [rows] = await connection.execute(
        `SELECT ${SELECT_FIELDS} FROM exercises WHERE workout_id = ?${filter} ORDER BY \`order\` ASC, id ASC`,
        params
      );

      return rows.map(normalize);
    } finally {
      connection.release();
    }
  }

  /**
   * Quantos itens do treino já têm dia no calendário
   * @param {number} workoutId
   * @returns {Promise<number>}
   */
  static async countAssigned(workoutId) {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS count FROM exercises WHERE workout_id = ? AND day_index IS NOT NULL',
        [workoutId]
      );

      return rows[0].count;
    } finally {
      connection.release();
    }
  }

  /**
   * Tira todos os itens do treino do calendário (voltam a "sem dia")
   * @returns {Promise<number>} itens alterados
   */
  static async clearDays(workoutId) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE exercises SET day_index = NULL WHERE workout_id = ? AND day_index IS NOT NULL',
        [workoutId]
      );

      return result.affectedRows;
    } finally {
      connection.release();
    }
  }

  /**
   * Tira do calendário os itens com dia acima de `max` (ex.: mês que passou a ter menos dias)
   * @returns {Promise<number>} itens alterados
   */
  static async clearDaysAbove(workoutId, max) {
    const connection = await pool.getConnection();

    try {
      const [result] = await connection.execute(
        'UPDATE exercises SET day_index = NULL WHERE workout_id = ? AND day_index > ?',
        [workoutId, max]
      );

      return result.affectedRows;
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
   * Troca a posição de dois exercícios do mesmo treino em um único comando (atômico).
   * @param {{id: number, order: number}} a
   * @param {{id: number, order: number}} b
   * @returns {Promise<void>}
   */
  static async swapOrders(a, b) {
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE exercises SET `order` = CASE id WHEN ? THEN ? WHEN ? THEN ? END WHERE id IN (?, ?)',
        [a.id, b.order, b.id, a.order, a.id, b.id]
      );
    } finally {
      connection.release();
    }
  }

  /**
   * Copia os itens de um dia para outros dias do mesmo treino, numa única transação.
   * mode 'append' soma ao fim dos dias de destino; 'replace' apaga antes os itens desses dias.
   * @param {number} workoutId
   * @param {number} fromDay - dia de origem
   * @param {number[]} toDays - dias de destino (sem repetir o de origem)
   * @param {'append'|'replace'} mode
   * @returns {Promise<{copied: number, removed: number}>}
   */
  static async copyDay(workoutId, fromDay, toDays, mode) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [source] = await connection.execute(
        `SELECT name, type, min_series, min_reps, progression_step, duration_min, distance_km, intensity,
                target_hr, cardio_moment, notes
           FROM exercises WHERE workout_id = ? AND day_index = ? ORDER BY \`order\` ASC, id ASC`,
        [workoutId, fromDay]
      );

      let removed = 0;

      if (mode === 'replace') {
        const placeholders = toDays.map(() => '?').join(', ');
        const [result] = await connection.execute(
          `DELETE FROM exercises WHERE workout_id = ? AND day_index IN (${placeholders})`,
          [workoutId, ...toDays]
        );
        removed = result.affectedRows;
      }

      const [[{ next_order: nextOrder }]] = await connection.execute(
        'SELECT COALESCE(MAX(`order`), 0) + 1 AS next_order FROM exercises WHERE workout_id = ?',
        [workoutId]
      );

      let order = nextOrder;
      for (const day of toDays) {
        for (const item of source) {
          await connection.execute(
            `INSERT INTO exercises
               (workout_id, name, type, min_series, min_reps, progression_step, duration_min, distance_km,
                intensity, target_hr, cardio_moment, notes, day_index, \`order\`)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              workoutId, item.name, item.type, item.min_series ?? null, item.min_reps ?? null,
              item.progression_step ?? null, item.duration_min ?? null, item.distance_km ?? null,
              item.intensity ?? null, item.target_hr ?? null, item.cardio_moment ?? null, item.notes ?? null,
              day, order,
            ]
          );
          order += 1;
        }
      }

      await connection.commit();
      return { copied: source.length * toDays.length, removed };
    } catch (err) {
      await connection.rollback();
      throw err;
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
