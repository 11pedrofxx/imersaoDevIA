/**
 * Tempo relativo em português: "agora", "há 5 min", "há 2 h", "ontem" ou a data.
 * @param {string|Date} value
 * @param {Date} [now]
 */
export function timeAgo(value, now = new Date()) {
  const date = new Date(value);
  const minutes = Math.floor((now - date) / 60000);

  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 7) return `há ${days} dias`;

  return date.toLocaleDateString('pt-BR');
}

/** "hoje", "ontem", "há 5 dias" a partir de uma quantidade de dias (null = "—"). */
export function daysAgoLabel(days) {
  if (days === null || days === undefined) return '—';
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  return `há ${days} dias`;
}

/** '2026-12-14' -> '14/12' */
export function shortWeekLabel(weekStart) {
  const [, month, day] = weekStart.split('-');
  return `${day}/${month}`;
}
