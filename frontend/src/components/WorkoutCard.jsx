import { Link } from 'react-router-dom';
import { Button } from './Button';
import { PERIOD_LABELS } from './WorkoutForm';

export const STATUS_LABELS = {
  active: 'Ativo',
  inactive: 'Inativo',
  archived: 'Arquivado',
};

function formatDate(value) {
  return new Date(value).toLocaleDateString('pt-BR');
}

/**
 * Card de treino na lista do personal
 * @param {object} props
 * @param {object} props.workout - item de GET /api/workouts (com exercise_count)
 * @param {function} props.onArchiveToggle - (workout) => Promise
 * @param {function} props.onDelete - (workout) => Promise
 * @param {boolean} props.busy - desabilita ações enquanto outra ação roda
 */
export function WorkoutCard({ workout, onArchiveToggle, onDelete, busy }) {
  const isArchived = workout.status === 'archived';

  return (
    <article className="workout-card">
      <div className="workout-card__top">
        <h2 className="workout-card__name">{workout.name}</h2>
        <span className={`badge badge--${workout.status}`}>{STATUS_LABELS[workout.status]}</span>
      </div>

      <dl className="workout-card__meta">
        <div>
          <dt>Período</dt>
          <dd>{PERIOD_LABELS[workout.period]}</dd>
        </div>
        <div>
          <dt>Exercícios</dt>
          <dd>{workout.exercise_count}</dd>
        </div>
        <div>
          <dt>Atualizado</dt>
          <dd>{formatDate(workout.updated_at)}</dd>
        </div>
      </dl>

      <div className="workout-card__actions">
        <Link to={`/treinos/${workout.id}`} className="button button--outline button--sm">
          Editar
        </Link>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => onArchiveToggle(workout)}
        >
          {isArchived ? 'Reativar' : 'Arquivar'}
        </Button>
        <Button size="sm" variant="danger" disabled={busy} onClick={() => onDelete(workout)}>
          Excluir
        </Button>
      </div>
    </article>
  );
}
