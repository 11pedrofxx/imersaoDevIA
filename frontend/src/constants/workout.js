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
