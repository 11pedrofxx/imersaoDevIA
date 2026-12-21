import { Icon } from './Icon';
import { RowMenu } from './RowMenu';
import { PERIOD_LABELS, formatDate } from '../constants/workout';

/**
 * Linha da tabela de treinos do dashboard
 * @param {object} props
 * @param {object} props.workout - item de GET /api/workouts (com exercise_count)
 * @param {function} props.onEdit - () => void
 * @param {function} props.onArchiveToggle - () => void
 * @param {function} props.onDelete - () => void
 */
export function WorkoutRow({ workout, onEdit, onArchiveToggle, onDelete }) {
  const isArchived = workout.status === 'archived';

  const menuItems = [
    { label: 'Editar treino', icon: 'dumbbell-menu', onSelect: onEdit },
    {
      label: isArchived ? 'Reativar treino' : 'Arquivar treino',
      icon: 'trash',
      onSelect: onArchiveToggle,
    },
    { label: 'Excluir treino', icon: 'trash-red', danger: true, onSelect: onDelete },
  ];

  return (
    <div className="wtable__row">
      <div className="wtable__main">
        <span className="tile">
          <Icon name="dumbbell-row" size={18} />
        </span>
        <div className="wtable__text">
          <p className="row-title">{workout.name}</p>
          {workout.description && <p className="row-sub">{workout.description}</p>}
          <p className="row-meta">
            {PERIOD_LABELS[workout.period]} · {workout.exercise_count} {workout.exercise_count === 1 ? 'exercício' : 'exercícios'} ·{' '}
            {formatDate(workout.updated_at)}
          </p>
        </div>
      </div>

      <div>
        <span className="tag">{PERIOD_LABELS[workout.period]}</span>
      </div>

      <div>{workout.exercise_count}</div>

      {/* Vinculação de alunos ainda não existe (fase 1.5) */}
      <div className="muted" title="Disponível após a vinculação de alunos">
        —
      </div>

      <div>{formatDate(workout.updated_at)}</div>

      <div className="wtable__menu">
        <RowMenu items={menuItems} label={`Ações do treino ${workout.name}`} />
      </div>
    </div>
  );
}
