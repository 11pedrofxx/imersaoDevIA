/**
 * Catálogo provisório de exercícios exibido na biblioteca do editor.
 * Ainda não existe endpoint de catálogo no backend: quando existir, esta lista
 * deve vir da API. Ao clicar, o exercício é adicionado ao treino com 3 × 10.
 */
export const EXERCISE_LIBRARY = [
  { name: 'Supino reto', group: 'Peito' },
  { name: 'Supino inclinado', group: 'Peito' },
  { name: 'Crucifixo', group: 'Peito' },
  { name: 'Puxada frontal', group: 'Costas' },
  { name: 'Remada curvada', group: 'Costas' },
  { name: 'Remada unilateral', group: 'Costas' },
  { name: 'Desenvolvimento', group: 'Ombros' },
  { name: 'Elevação lateral', group: 'Ombros' },
  { name: 'Tríceps corda', group: 'Braços' },
  { name: 'Agachamento livre', group: 'Pernas' },
];

export const LIBRARY_GROUPS = ['Peito', 'Costas', 'Ombros', 'Braços', 'Pernas'];

export const DEFAULT_EXERCISE_SERIES = 3;
export const DEFAULT_EXERCISE_REPS = 10;
