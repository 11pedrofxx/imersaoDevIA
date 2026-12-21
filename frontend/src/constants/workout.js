export const PERIOD_LABELS = { week: 'Semana', month: 'Mês' };

export const STATUS_LABELS = {
  active: 'Ativo',
  inactive: 'Inativo',
  archived: 'Arquivado',
};

export const STATUS_TABS = [
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
  { value: 'archived', label: 'Arquivados' },
];

export function formatDate(value) {
  return new Date(value).toLocaleDateString('pt-BR');
}

/** Carga em pt-BR: 22.5 -> "22,5 kg" */
export function formatKg(value) {
  const n = Number(value ?? 0);
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
}

/** Duração em segundos -> "48 min" (ou "1 h 05 min") */
export function formatDurationMinutes(seconds) {
  const total = Math.round(Number(seconds ?? 0) / 60);
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min`;
}

/** Momento do cardio no treino */
export const CARDIO_MOMENT_LABELS = {
  warmup: 'Aquecimento',
  post_workout: 'Pós-treino',
  separate_session: 'Sessão separada',
};

export const CARDIO_MOMENT_OPTIONS = Object.entries(CARDIO_MOMENT_LABELS).map(([value, label]) => ({
  value,
  label,
}));

/**
 * Resumo de um item de cardio em partes: ["30 min", "5,5 km", "PSE 6", "140 bpm"].
 * Só inclui o que foi preenchido.
 */
export function cardioDetails(item) {
  const parts = [`${item.duration_min} min`];

  if (item.distance_km !== null && item.distance_km !== undefined) {
    parts.push(`${Number(item.distance_km).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km`);
  }
  if (item.intensity) parts.push(item.intensity);
  if (item.target_hr) parts.push(`${item.target_hr} bpm`);

  return parts;
}

// ---------- Calendário do treino ----------
// Treino semanal: dia 1 = segunda ... 7 = domingo. Treino mensal: dia = dia do mês de referência ('AAAA-MM').

export const WEEKDAYS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Mês atual como 'AAAA-MM'. */
export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Quantidade de dias de 'AAAA-MM'. */
export function daysInMonth(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

/** Soma (ou subtrai) meses de 'AAAA-MM'. */
export function shiftMonth(yearMonth, delta) {
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** 'AAAA-MM' -> 'Dezembro 2026'. */
export function monthTitle(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  const name = new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

/** Dia da semana de uma data do mês: 1 = segunda ... 7 = domingo. */
export function weekdayOf(yearMonth, day) {
  const [year, month] = yearMonth.split('-').map(Number);
  return ((new Date(year, month - 1, day).getDay() + 6) % 7) + 1;
}

/** Maior dia válido do calendário do treino (7 no semanal; dias do mês no mensal). */
export function maxDay(workout) {
  return workout.period === 'month' ? daysInMonth(workout.reference_month || currentMonth()) : 7;
}

/** "Segunda-feira" (semanal) ou "Segunda, 7 de dezembro" (mensal). */
export function dayLabel(workout, day) {
  if (workout.period !== 'month') return WEEKDAYS[day - 1];

  const ym = workout.reference_month || currentMonth();
  const [year, month] = ym.split('-').map(Number);
  const weekday = WEEKDAYS[weekdayOf(ym, day) - 1].split('-')[0];
  const monthName = new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  return `${weekday}, ${day} de ${monthName}`;
}

/** Nome curto para botões e etiquetas: "segunda" (semanal) ou "dia 7" (mensal). */
export function dayShortName(period, day) {
  return period === 'month' ? `dia ${day}` : WEEKDAYS[day - 1].split('-')[0].toLowerCase();
}

/** O dia do calendário que corresponde a hoje, ou null (mensal em outro mês). */
export function todayDay(workout) {
  const now = new Date();

  if (workout.period !== 'month') return ((now.getDay() + 6) % 7) + 1;

  return (workout.reference_month || currentMonth()) === currentMonth() ? now.getDate() : null;
}

/** Contagem de itens por dia: { 1: 3, 2: 2, ... } (itens sem dia ficam de fora). */
export function countByDay(exercises) {
  return exercises.reduce((acc, item) => {
    if (item.day_index !== null && item.day_index !== undefined) {
      acc[item.day_index] = (acc[item.day_index] || 0) + 1;
    }
    return acc;
  }, {});
}

/** O treino já tem algum item com dia definido (modo calendário)? */
export function hasCalendar(exercises) {
  return exercises.some((item) => item.day_index !== null && item.day_index !== undefined);
}

/** Opções do campo "Dia" dos formulários de item: sem dia + todos os dias do calendário. */
export function dayOptions(workout) {
  const options = [{ value: '', label: 'Sem dia' }];

  if (workout.period === 'month') {
    const ym = workout.reference_month || currentMonth();
    for (let day = 1; day <= daysInMonth(ym); day += 1) {
      options.push({ value: String(day), label: `${day} · ${WEEKDAYS_SHORT[weekdayOf(ym, day) - 1]}` });
    }
  } else {
    WEEKDAYS.forEach((name, index) => options.push({ value: String(index + 1), label: name }));
  }

  return options;
}
