import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import WorkoutService from '../services/workoutService';
import PersonalService from '../services/personalService';
import { RecordService } from '../services/executionService';
import { StudentShell } from '../components/StudentShell';
import { Icon } from '../components/Icon';
import '../styles/catalog.css';
import { CARDIO_MOMENT_LABELS, PERIOD_LABELS, cardioDetails, formatDate, formatKg } from '../constants/workout';

/**
 * Detalhe do treino para o aluno (Figma: "Aluno · Detalhe do Treino").
 * Mostra o record atual de cada exercício e leva à execução.
 */
export default function StudentWorkoutPage() {
  const { id } = useParams();
  const [workout, setWorkout] = useState(null);
  const [personalName, setPersonalName] = useState('');
  const [recordsByExercise, setRecordsByExercise] = useState({});
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    Promise.all([
      WorkoutService.getById(id),
      PersonalService.listMyPersonals(),
      RecordService.list(),
    ])
      .then(([details, personals, records]) => {
        if (cancelled) return;
        setWorkout(details);
        const owner = personals.find((p) => p.personal_id === details.personal_id);
        setPersonalName(owner ? owner.name : '');
        setRecordsByExercise(Object.fromEntries(records.map((r) => [r.exercise_id, r])));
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

  const cardioCount = workout.exercises.filter((item) => item.type === 'cardio').length;
  const strengthCount = workout.exercises.length - cardioCount;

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

        <h2 className="ss-heading">
          {strengthCount} {strengthCount === 1 ? 'exercício' : 'exercícios'}
          {cardioCount > 0 ? ` + ${cardioCount} cardio` : ''}
        </h2>

        <ol className="ss-exercises">
          {workout.exercises.map((exercise, index) =>
            exercise.type === 'cardio' ? (
              <li key={exercise.id} className="ss-exercise ss-exercise--cardio">
                <span className="ss-exercise__order">{index + 1}</span>
                <div className="ss-exercise__info">
                  <p className="ss-exercise__name">
                    <Icon name="activity-accent" size={16} /> {exercise.name}
                  </p>
                  <p className="ss-exercise__rx">{cardioDetails(exercise).join(' · ')}</p>
                  {exercise.notes && <p className="ss-exercise__notes">{exercise.notes}</p>}
                </div>
                <div className="ss-exercise__record">
                  <p className="ss-exercise__record-label">Momento</p>
                  <p className="ss-exercise__record-value">{CARDIO_MOMENT_LABELS[exercise.cardio_moment]}</p>
                </div>
              </li>
            ) : (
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
                <p className="ss-exercise__record-value">
                  {recordsByExercise[exercise.id]
                    ? `${formatKg(recordsByExercise[exercise.id].best_load)} × ${recordsByExercise[exercise.id].best_reps}`
                    : '—'}
                </p>
              </div>
            </li>
            )
          )}
        </ol>

        <div className="ss-cta">
          <Link
            to={`/meus-treinos/${workout.id}/executar`}
            className="button button--primary button--lg button--full-width"
          >
            Iniciar treino
          </Link>
        </div>
      </div>
    </StudentShell>
  );
}
