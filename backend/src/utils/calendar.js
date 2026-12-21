const { ValidationError } = require('./errors');

/** Mês atual como 'AAAA-MM'. */
function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Quantidade de dias do mês 'AAAA-MM'. */
function daysInMonth(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

/** 'AAAA-MM' -> 'AAAA-MM-01' (valor gravado na coluna DATE). */
function monthStart(yearMonth) {
  return `${yearMonth}-01`;
}

const WEEKDAY_NAMES = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];

/** Nome do dia para textos: "Terça-feira" (semanal) ou "dia 7" (mensal). */
function dayName(period, day) {
  return period === 'month' ? `dia ${day}` : WEEKDAY_NAMES[day - 1];
}

/**
 * Maior dia válido no calendário do treino:
 * semanal = 7 (segunda a domingo); mensal = dias do mês de referência.
 */
function maxDay(workout) {
  return workout.period === 'month' ? daysInMonth(workout.reference_month || currentMonth()) : 7;
}

/**
 * Garante que o dia existe no calendário do treino.
 * @param {{period: string, reference_month?: string|null}} workout
 * @param {number} day
 * @throws {ValidationError}
 */
function assertValidDay(workout, day) {
  const max = maxDay(workout);

  if (!Number.isInteger(day) || day < 1 || day > max) {
    throw new ValidationError(
      workout.period === 'month'
        ? `Dia deve ser entre 1 e ${max} (dias do mês do treino)`
        : 'Dia deve ser de 1 (segunda) a 7 (domingo)'
    );
  }
}

module.exports = { currentMonth, daysInMonth, monthStart, maxDay, assertValidDay, dayName };
