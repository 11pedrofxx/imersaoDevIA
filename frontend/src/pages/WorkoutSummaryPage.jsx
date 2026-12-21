import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RecordCard } from '../components/RecordCard';
import { Icon } from '../components/Icon';
import { formatDurationMinutes, formatKg } from '../constants/workout';
import '../styles/execution.css';

/**
 * Resumo após finalizar o treino (Figma: "Aluno · Treino Concluído").
 * Recebe o resultado da finalização pelo estado da navegação.
 */
export default function WorkoutSummaryPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  if (!state?.summary) {
    return (
      <div className="exec-page">
        <div className="exec-body">
          <p className="empty-state">Resumo indisponível. Os records já foram salvos.</p>
          <Link to="/treinos" className="button button--primary button--lg button--full-width">
            Voltar para treinos
          </Link>
        </div>
      </div>
    );
  }

  const { summary, newRecords, volume, workoutName, personalName, dayLabel } = state;
  const { items, exercises_total: total, exercises_completed: completed, duration } = summary;

  const metCount = items.filter((i) => i.meets_minimum).length;
  const percent = total > 0 ? (metCount / total) * 100 : 0;
  const firstBelow = items.find((i) => i.completed && !i.meets_minimum);
  const nameOf = (exerciseId) => items.find((i) => i.exercise_id === exerciseId)?.name ?? '';

  const handleConfirm = () => {
    toast.success('Treino salvo.');
    navigate('/treinos', { replace: true });
  };

  return (
    <div className="exec-page">
      <div className="exec-body exec-summary">
        <div className="exec-summary__hero">
          <span className="exec-summary__trophy">
            <Icon name="trophy-gold" size={32} />
          </span>
          <p className="exec-summary__kicker">
            {newRecords.length > 0
              ? `${newRecords.length} ${newRecords.length === 1 ? 'novo record' : 'novos records'}!`
              : 'Nenhum record nesta vez'}
          </p>
          <h1 className="exec-summary__title">Treino concluído</h1>
          <p className="exec-summary__meta">
            {workoutName}
            {dayLabel ? ` · ${dayLabel}` : ''}
            {personalName ? ` · ${personalName}` : ''}
          </p>
        </div>

        <div className="exec-stats">
          <div className="exec-stat">
            <p className="exec-stat__value">{formatDurationMinutes(duration)}</p>
            <p className="exec-stat__label">Tempo total</p>
          </div>
          <div className="exec-stat">
            <p className="exec-stat__value">
              {completed}/{total}
            </p>
            <p className="exec-stat__label">Exercícios</p>
          </div>
          <div className="exec-stat">
            <p className="exec-stat__value">{formatKg(volume)}</p>
            <p className="exec-stat__label">Volume</p>
          </div>
        </div>

        {newRecords.length > 0 && (
          <>
            <h2 className="exec-summary__heading">Records batidos</h2>
            {newRecords.map((record) => (
              <RecordCard
                key={record.exerciseId}
                exercise={nameOf(record.exerciseId)}
                detail={
                  record.previous
                    ? `Antes: ${formatKg(record.previous.best_load)} × ${record.previous.best_reps}`
                    : 'Primeiro registro'
                }
                load={record.load}
                reps={record.reps}
              />
            ))}
          </>
        )}

        <div className="exec-minimums">
          <div className="exec-minimums__head">
            <p>Mínimos do personal</p>
            <p>
              {metCount} de {total}
            </p>
          </div>
          <div className="exec-minimums__track">
            <span style={{ width: `${percent}%` }} />
          </div>
          <p className="exec-minimums__text">
            {firstBelow ? `${firstBelow.name} ficou abaixo do mínimo.` : 'Todos os mínimos foram atingidos.'}
          </p>
        </div>
      </div>

      <div className="exec-cta exec-summary__cta">
        <button type="button" className="button button--primary button--lg button--full-width" onClick={handleConfirm}>
          Confirmar e salvar
        </button>
        <button
          type="button"
          className="button button--ghost button--lg button--full-width"
          disabled
          title="Descarte de execução ainda não existe no servidor"
        >
          Descartar treino
        </button>
      </div>
    </div>
  );
}
