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
