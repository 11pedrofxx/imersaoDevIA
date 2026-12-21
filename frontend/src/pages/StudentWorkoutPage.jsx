import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import WorkoutService from '../services/workoutService';
import PersonalService from '../services/personalService';
import { StudentShell } from '../components/StudentShell';
import { Icon } from '../components/Icon';
import { PERIOD_LABELS, formatDate } from '../constants/workout';

/**
 * Detalhe do treino para o aluno (Figma: "Aluno · Detalhe do Treino").
 * O record de cada exercício entra na fase de execução (1.9); por ora aparece como "—".
 */
export default function StudentWorkoutPage() {
  const { id } = useParams();
  const [workout, setWorkout] = useState(null);
  const [personalName, setPersonalName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    Promise.all([WorkoutService.getById(id), PersonalService.listMyPersonals()])
      .then(([details, personals]) => {
        if (cancelled) return;
        setWorkout(details);
        const owner = personals.find((p) => p.personal_id === details.personal_id);
        setPersonalName(owner ? owner.name : '');
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <StudentShell>
        <p className="vinc-status ss-page">Carregando…</p>
      </StudentShell>
    );
  }

  if (error || !workout) {
    return (
      <StudentShell>
        <div className="ss-page">
          <Link to="/treinos" className="ss-back" aria-label="Voltar para treinos">
            <Icon name="chevron-left" size={20} />
          </Link>
          <p className="empty-state">{error || 'Treino não encontrado.'}</p>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="ss-page ss-page--detail">
        <header className="ss-detail__head">
          <Link to="/treinos" className="ss-back" aria-label="Voltar para treinos">
            <Icon name="chevron-left" size={20} />
          </Link>
          <p className="ss-detail__title">Detalhe do treino</p>
          <span className="ss-back__spacer" aria-hidden="true" />
        </header>

        <span className="tag">{PERIOD_LABELS[workout.period]}</span>
        <h1 className="ss-detail__name">{workout.name}</h1>
        <p className="ss-detail__meta">
          {personalName ? `por ${personalName} · ` : ''}Atualizado {formatDate(workout.updated_at)}
        </p>

        {workout.description && (
          <div className="ss-note">
            <Icon name="message-accent" size={18} />
            <p>{workout.description}</p>
          </div>
        )}

        <h2 className="ss-heading">{workout.exercises.length} exercícios</h2>

        <ol className="ss-exercises">
          {workout.exercises.map((exercise, index) => (
            <li key={exercise.id} className="ss-exercise">
              <span className="ss-exercise__order">{index + 1}</span>
              <div className="ss-exercise__info">
                <p className="ss-exercise__name">{exercise.name}</p>
                <p className="ss-exercise__rx">
                  {exercise.min_series} séries × {exercise.min_reps} reps mín.
                </p>
                {exercise.notes && <p className="ss-exercise__notes">{exercise.notes}</p>}
              </div>
              <div className="ss-exercise__record">
                <p className="ss-exercise__record-label">Record</p>
                <p className="ss-exercise__record-value">—</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="ss-cta">
          <button type="button" className="button button--primary button--lg button--full-width" disabled>
            Iniciar treino
          </button>
        </div>
      </div>
    </StudentShell>
  );
}
