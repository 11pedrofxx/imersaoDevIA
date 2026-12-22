import { Icon } from './Icon';
import { RowMenu } from './RowMenu';
import { PERIOD_LABELS, formatDate } from '../constants/workout';

/**
 * Linha da tabela de treinos do dashboard
 * @param {object} props
 * @param {object} props.workout - item de GET /api/workouts (com exercise_count)
 * @param {function} props.onEdit - () => void
 * @param {function} props.onAssign - () => void (atribuir a alunos)
 * @param {function} props.onDuplicate - () => void
 * @param {function} props.onArchiveToggle - () => void
 * @param {function} props.onDelete - () => void
 */
/** Para quem é o treino: "Sem alunos", o nome (1 aluno) ou "Maria +2". */
function studentsLabel(workout) {
  if (workout.students_count === 0) return 'Sem alunos';
  if (workout.students_count === 1) return workout.first_student_name;
  return `${workout.first_student_name} +${workout.students_count - 1}`;
}

export function WorkoutRow({ workout, onEdit, onAssign, onDuplicate, onArchiveToggle, onDelete }) {
  const isArchived = workout.status === 'archived';
  const hasStudents = workout.students_count > 0;

  const menuItems = [
    { label: 'Editar treino', icon: 'dumbbell-menu', onSelect: onEdit },
    { label: 'Atribuir a alunos', icon: 'users-secondary', onSelect: onAssign },
    { label: 'Duplicar treino', icon: 'copy-light', onSelect: onDuplicate },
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
            {studentsLabel(workout)} · {formatDate(workout.updated_at)}
          </p>
        </div>
      </div>

      <div>
        <span className="tag">{PERIOD_LABELS[workout.period]}</span>
      </div>

      <div>{workout.exercise_count}</div>

      <div
        className={hasStudents ? '' : 'muted'}
        title={hasStudents ? undefined : 'Nenhum aluno vê este treino ainda'}
      >
        {studentsLabel(workout)}
      </div>

      <div>{formatDate(workout.updated_at)}</div>

      <div className="wtable__menu">
        <RowMenu items={menuItems} label={`Ações do treino ${workout.name}`} />
      </div>
    </div>
  );
}
