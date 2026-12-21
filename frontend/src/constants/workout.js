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
