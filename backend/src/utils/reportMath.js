/**
 * Cálculos de datas dos relatórios (semana começa na segunda-feira). Funções puras, sem banco.
 */

/** 'AAAA-MM-DD' no fuso local. */
function ymd(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Segunda-feira da semana da data (meia-noite local). */
function weekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** Lê 'AAAA-MM-DD' como data local ao meio-dia (evita saltos de horário de verão). */
function parseYmd(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

/**
 * Início da semana atual como Date. `now` pode ser uma Date (calcula pelo relógio local) ou o início
 * da semana atual já calculado pelo banco ('AAAA-MM-DD'), que evita diferença de fuso entre app e banco.
 */
function currentWeekStart(now) {
  return typeof now === 'string' ? parseYmd(now) : weekStart(now);
}

/**
 * Inícios das últimas `count` semanas, da mais antiga à atual (esta última inclusive).
 * @param {number} count
 * @param {Date|string} [now] - data de referência ou início da semana atual ('AAAA-MM-DD')
 * @returns {string[]} 'AAAA-MM-DD'
 */
function lastWeeks(count, now = new Date()) {
  const current = currentWeekStart(now);

  return Array.from({ length: count }, (_, i) => {
    const d = new Date(current);
    d.setDate(d.getDate() - 7 * (count - 1 - i));
    return ymd(d);
  });
}

/**
 * Série semanal completa: semanas sem treino entram com zeros.
 * @param {{week_start: string, workouts?: number, seconds?: number, volume?: number}[]} rows
 * @returns {{week_start: string, workouts: number, seconds: number, volume: number}[]}
 */
function fillWeeks(rows, count, now = new Date()) {
  const byWeek = new Map(rows.map((row) => [row.week_start, row]));

  return lastWeeks(count, now).map((week) => {
    const row = byWeek.get(week);
    return {
      week_start: week,
      workouts: Number(row?.workouts ?? 0),
      seconds: Number(row?.seconds ?? 0),
      volume: Number(row?.volume ?? 0),
    };
  });
}

/**
 * Sequência: semanas seguidas com ao menos um treino. Conta a partir da semana atual se ela já
 * tem treino; senão a partir da anterior (a sequência não se perde na segunda-feira de manhã).
 * @param {Set<string>|string[]} trainedWeeks - inícios de semana ('AAAA-MM-DD') com treino
 * @returns {number}
 */
function streakWeeks(trainedWeeks, now = new Date()) {
  const weeks = trainedWeeks instanceof Set ? trainedWeeks : new Set(trainedWeeks);
  const cursor = currentWeekStart(now);

  if (!weeks.has(ymd(cursor))) cursor.setDate(cursor.getDate() - 7);

  let count = 0;
  while (weeks.has(ymd(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return count;
}

/** Dias inteiros desde a data (null se nunca). */
function daysSince(date, now = new Date()) {
  if (!date) return null;
  return Math.max(0, Math.floor((now - new Date(date)) / 86400000));
}

/**
 * Situação do aluno pelo tempo sem treinar:
 * em dia (até 7 dias), atenção (8 a 14) e parado (mais de 14 ou nunca treinou).
 */
function statusFromDays(days) {
  if (days === null) return 'stalled';
  if (days <= 7) return 'on_track';
  if (days <= 14) return 'attention';
  return 'stalled';
}

module.exports = { ymd, weekStart, parseYmd, currentWeekStart, lastWeeks, fillWeeks, streakWeeks, daysSince, statusFromDays };
