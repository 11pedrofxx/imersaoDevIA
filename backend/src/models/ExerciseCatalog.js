const pool = require('../config/database');

class ExerciseCatalog {
  /**
   * Todos os exercícios do catálogo, na ordem de exibição
   * @returns {Promise<object[]>}
   */
  static async findAll() {
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        'SELECT id, name, main_group, subgroup, type FROM exercise_catalog ORDER BY sort_order ASC, id ASC'
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Grava os itens (upsert por nome): atualiza grupo, subgrupo, tipo e ordem dos que já existem.
   * @param {object[]} items - {name, main_group, subgroup, type, sort_order}
   * @returns {Promise<void>}
   */
  static async upsertMany(items) {
    if (items.length === 0) return;

    const connection = await pool.getConnection();

    try {
      const rows = items.map((i) => [i.name, i.main_group, i.subgroup, i.type, i.sort_order]);

      await connection.query(
        `INSERT INTO exercise_catalog (name, main_group, subgroup, type, sort_order)
         VALUES ? AS incoming
         ON DUPLICATE KEY UPDATE
           main_group = incoming.main_group,
           subgroup = incoming.subgroup,
           type = incoming.type,
           sort_order = incoming.sort_order`,
        [rows]
      );
    } finally {
      connection.release();
    }
  }
}

module.exports = ExerciseCatalog;
