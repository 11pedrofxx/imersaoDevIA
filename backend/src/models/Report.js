const pool = require('../config/database');

/**
 * Consultas dos relatórios. Só execuções finalizadas (duration IS NOT NULL) contam.
 * Com `personalId`, só treinos desse personal entram (visão do personal sobre um aluno).
 */

// Início da semana (segunda) em SQL, como 'AAAA-MM-DD'
const WEEK_START = "DATE_FORMAT(DATE_SUB(DATE(e.executed_at), INTERVAL WEEKDAY(e.executed_at) DAY), '%Y-%m-%d')";

/** Condições comuns: aluno, finalizada, treino do personal (opcional) e período (opcional). */
function filters({ studentId, personalId, days, weeks }) {
  const where = ['e.student_id = ?', 'e.duration IS NOT NULL'];
  const params = [studentId];

  if (personalId) {
    where.push('w.personal_id = ?');
    params.push(personalId);
  }
  if (days) {
    where.push('e.executed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)');
    params.push(days);
  }
  if (weeks) {
    // Início da primeira semana da janela
    where.push('e.executed_at >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL ? WEEK)');
    params.push(weeks - 1);
  }

  return { sql: where.join(' AND '), params };
}

async function query(sql, params) {
  const connection = await pool.getConnection();

  try {
    const [rows] = await connection.execute(sql, params);
    return rows;
  } finally {
    connection.release();
  }
}

const EXEC_JOIN = 'FROM workout_executions e JOIN workouts w ON w.id = e.workout_id';
const RECORD_JOIN = `FROM exercise_records r
  JOIN workout_executions e ON e.id = r.execution_id
  JOIN exercises ex ON ex.id = r.exercise_id
  JOIN workouts w ON w.id = ex.workout_id`;

class Report {
  /** Treinos, tempo e dias ativos no período. */
  static async periodTotals(opts) {
    const f = filters(opts);
    const [row] = await query(
      `SELECT COUNT(*) AS workouts, COALESCE(SUM(e.duration), 0) AS seconds,
              COUNT(DISTINCT DATE(e.executed_at)) AS active_days
       ${EXEC_JOIN} WHERE ${f.sql}`,
      f.params
    );
    return row;
  }

  /** Volume (carga × repetições de cada série) no período. */
  static async periodVolume(opts) {
    const f = filters(opts);
    const [row] = await query(
      `SELECT COALESCE(SUM(COALESCE(r.\`load\`, 0) * r.reps_done), 0) AS volume ${RECORD_JOIN} WHERE ${f.sql}`,
      f.params
    );
    return Number(row.volume);
  }

  /**
   * Última execução finalizada (todo o histórico) e há quantos dias foi.
   * Os dias são calculados no banco (TIMESTAMPDIFF): não dependem do fuso do app.
   * @returns {Promise<{last_at: Date|null, days_since: number|null}>}
   */
  static async lastWorkout(opts) {
    const f = filters(opts);
    const [row] = await query(
      `SELECT MAX(e.executed_at) AS last_at, TIMESTAMPDIFF(DAY, MAX(e.executed_at), NOW()) AS days_since
       ${EXEC_JOIN} WHERE ${f.sql}`,
      f.params
    );
    return { last_at: row.last_at, days_since: row.days_since === null ? null : Number(row.days_since) };
  }

  /** Início da semana atual ('AAAA-MM-DD', segunda-feira) segundo o relógio do banco. */
  static async currentWeekStart() {
    const [row] = await query("SELECT DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), '%Y-%m-%d') AS week_start", []);
    return row.week_start;
  }

  /** Treinos e tempo por semana nas últimas `weeks` semanas. */
  static async weeklyWorkouts(opts) {
    const f = filters(opts);
    return query(
      `SELECT ${WEEK_START} AS week_start, COUNT(*) AS workouts, COALESCE(SUM(e.duration), 0) AS seconds
       ${EXEC_JOIN} WHERE ${f.sql} GROUP BY week_start`,
      f.params
    );
  }

  /** Volume por semana nas últimas `weeks` semanas. */
  static async weeklyVolume(opts) {
    const f = filters(opts);
    return query(
      `SELECT ${WEEK_START} AS week_start, COALESCE(SUM(COALESCE(r.\`load\`, 0) * r.reps_done), 0) AS volume
       ${RECORD_JOIN} WHERE ${f.sql} GROUP BY week_start`,
      f.params
    );
  }

  /** Semanas (início) em que o aluno treinou, nas últimas `weeks` semanas (para a sequência). */
  static async trainedWeeks(opts) {
    const f = filters(opts);
    const rows = await query(`SELECT DISTINCT ${WEEK_START} AS week_start ${EXEC_JOIN} WHERE ${f.sql}`, f.params);
    return rows.map((row) => row.week_start);
  }

  /** Records que o aluno tem e foram batidos no período. */
  static async recordsInPeriod({ studentId, personalId, days }) {
    const where = ['b.student_id = ?', 'b.record_date >= DATE_SUB(NOW(), INTERVAL ? DAY)'];
    const params = [studentId, days];

    if (personalId) {
      where.push('w.personal_id = ?');
      params.push(personalId);
    }

    const [row] = await query(
      `SELECT COUNT(*) AS count
       FROM exercise_best_records b
       JOIN exercises ex ON ex.id = b.exercise_id
       JOIN workouts w ON w.id = ex.workout_id
       WHERE ${where.join(' AND ')}`,
      params
    );
    return row.count;
  }

  /** Exercícios com histórico do aluno (mais recente primeiro). */
  static async exerciseList({ studentId, personalId }) {
    const f = filters({ studentId, personalId });
    return query(
      `SELECT ex.id AS exercise_id, ex.name, w.name AS workout_name,
              COUNT(DISTINCT e.id) AS sessions, MAX(r.\`load\`) AS best_load, MAX(e.executed_at) AS last_at
       ${RECORD_JOIN} WHERE ${f.sql}
       GROUP BY ex.id, ex.name, w.name ORDER BY last_at DESC`,
      f.params
    );
  }

  /** Séries do aluno em um exercício, da mais antiga à mais recente (a agregação por treino é feita no serviço). */
  static async exerciseSets({ studentId, exerciseId, personalId }) {
    const f = filters({ studentId, personalId });
    return query(
      `SELECT e.id AS execution_id, e.executed_at, r.\`load\`, r.reps_done
       ${RECORD_JOIN} WHERE ${f.sql} AND r.exercise_id = ?
       ORDER BY e.executed_at ASC, e.id ASC, r.id ASC LIMIT 2000`,
      [...f.params, exerciseId]
    );
  }

  // ---------- Visão do personal: todos os alunos vinculados ----------

  /** Treinos e tempo por aluno no período (alunos ainda vinculados ao personal). */
  static async studentsTotals(personalId, days) {
    return query(
      `SELECT e.student_id, COUNT(*) AS workouts, COALESCE(SUM(e.duration), 0) AS seconds
       ${EXEC_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL AND e.executed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY e.student_id`,
      [personalId, days]
    );
  }

  static async studentsLastWorkout(personalId) {
    return query(
      `SELECT e.student_id, MAX(e.executed_at) AS last_at,
              TIMESTAMPDIFF(DAY, MAX(e.executed_at), NOW()) AS days_since
       ${EXEC_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL
       GROUP BY e.student_id`,
      [personalId]
    );
  }

  static async studentsVolume(personalId, days) {
    return query(
      `SELECT e.student_id, COALESCE(SUM(COALESCE(r.\`load\`, 0) * r.reps_done), 0) AS volume
       ${RECORD_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL AND e.executed_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY e.student_id`,
      [personalId, days]
    );
  }

  static async studentsRecords(personalId, days) {
    return query(
      `SELECT b.student_id, COUNT(*) AS records
       FROM exercise_best_records b
       JOIN exercises ex ON ex.id = b.exercise_id
       JOIN workouts w ON w.id = ex.workout_id
       JOIN personal_student ps ON ps.student_id = b.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND b.record_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY b.student_id`,
      [personalId, days]
    );
  }

  /** Semanas com treino de cada aluno (para a sequência). */
  static async studentsTrainedWeeks(personalId, weeks) {
    return query(
      `SELECT DISTINCT e.student_id, ${WEEK_START} AS week_start
       ${EXEC_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL
         AND e.executed_at >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL ? WEEK)`,
      [personalId, weeks - 1]
    );
  }

  /** Treinos concluídos por semana, somando todos os alunos do personal. */
  static async personalWeekly(personalId, weeks) {
    return query(
      `SELECT ${WEEK_START} AS week_start, COUNT(*) AS workouts, COALESCE(SUM(e.duration), 0) AS seconds
       ${EXEC_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL
         AND e.executed_at >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL ? WEEK)
       GROUP BY week_start`,
      [personalId, weeks - 1]
    );
  }

  /** Volume por semana somando todos os alunos do personal. */
  static async personalWeeklyVolume(personalId, weeks) {
    return query(
      `SELECT ${WEEK_START} AS week_start, COALESCE(SUM(COALESCE(r.\`load\`, 0) * r.reps_done), 0) AS volume
       ${RECORD_JOIN}
       JOIN personal_student ps ON ps.student_id = e.student_id AND ps.personal_id = w.personal_id
       WHERE w.personal_id = ? AND e.duration IS NOT NULL
         AND e.executed_at >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL ? WEEK)
       GROUP BY week_start`,
      [personalId, weeks - 1]
    );
  }
}

module.exports = Report;
