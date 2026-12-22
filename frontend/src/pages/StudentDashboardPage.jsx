import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PersonalService from '../services/personalService';
import WorkoutService from '../services/workoutService';
import { RecordService } from '../services/executionService';
import ReportService from '../services/reportService';
import { daysAgoLabel } from '../utils/time';
import { useAuth } from '../hooks/useAuth';
import { StudentShell } from '../components/StudentShell';
import { Icon } from '../components/Icon';
import { NotificationBell } from '../components/NotificationBell';
import { PERIOD_LABELS, dayLabel, dayShortName, formatDate, hasCalendar, todayDay } from '../constants/workout';

function todayLabel() {
  return new Date()
    .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })
    .replace(' de ', ' ');
}

/**
 * Card "Próximo treino". Treino com calendário: mostra o treino de hoje e leva direto à execução do dia;
 * em dia de descanso, leva ao calendário completo.
 */
function NextWorkoutCard({ workout }) {
  const calendar = hasCalendar(workout.exercises);
  const today = calendar ? todayDay(workout) : null;
  const items = calendar ? workout.exercises.filter((item) => item.day_index === today) : workout.exercises;
  const hasStrength = items.some((item) => item.type !== 'cardio');

  let action = (
    <Link to={`/meus-treinos/${workout.id}/executar`} className="button button--primary button--lg button--full-width">
      Iniciar treino
    </Link>
  );

  if (calendar) {
    action = hasStrength ? (
      <Link
        to={`/meus-treinos/${workout.id}/executar?dia=${today}`}
        className="button button--primary button--lg button--full-width"
      >
        Iniciar treino de {dayShortName(workout.period, today)}
      </Link>
    ) : (
      <Link to={`/meus-treinos/${workout.id}`} className="button button--secondary button--lg button--full-width">
        Ver calendário
      </Link>
    );
  }

  return (
    <aside className="ss-next">
      <p className="ss-label ss-label--accent">{calendar ? 'Treino de hoje' : 'Próximo treino'}</p>
      <p className="ss-next__name">{workout.name}</p>
      <p className="ss-next__meta">
        {calendar
          ? today
            ? `${dayLabel(workout, today)} · ${items.length === 0 ? 'descanso' : `${items.length} itens`}`
            : 'Hoje fora do mês deste treino'
          : `${workout.exercises.length} exercícios`}
      </p>
      <ul className="ss-next__list">
        {items.slice(0, 3).map((exercise) => (
          <li key={exercise.id}>
            <Icon name="check" size={14} />
            {exercise.type === 'cardio'
              ? `${exercise.name} · ${exercise.duration_min} min`
              : `${exercise.name} · ${exercise.min_series} × ${exercise.min_reps}`}
          </li>
        ))}
      </ul>
      {action}
    </aside>
  );
}

/**
 * Dashboard do aluno (Figma: "Aluno · Meus Treinos" e "Web · Aluno · Treinos").
 * Dados reais: personais vinculados, treinos ativos e o próximo treino.
 * Records, sequência e último treino vêm dos relatórios (2.2); "—" enquanto carregam.
 */
export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [personals, setPersonals] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [nextWorkout, setNextWorkout] = useState(null);
  const [isLoadingPersonals, setIsLoadingPersonals] = useState(true);
  const [isLoadingWorkouts, setIsLoadingWorkouts] = useState(false);
  const [recordCount, setRecordCount] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => {
    ReportService.studentSummary(30)
      .then(setReport)
      .catch(() => setReport(null));
  }, []);

  useEffect(() => {
    RecordService.list()
      .then((data) => setRecordCount(data.length))
      .catch(() => setRecordCount(null));
  }, []);

  useEffect(() => {
    PersonalService.listMyPersonals()
      .then((data) => {
        setPersonals(data);
        if (data.length > 0) setSelectedId(data[0].personal_id);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setIsLoadingPersonals(false));
  }, []);

  useEffect(() => {
    if (selectedId === null) return undefined;

    let cancelled = false;
    setIsLoadingWorkouts(true);
    setNextWorkout(null);

    WorkoutService.listForStudent(selectedId)
      .then(async (list) => {
        if (cancelled) return;
        setWorkouts(list);
        if (list.length > 0) {
          const details = await WorkoutService.getById(list[0].id);
          if (!cancelled) setNextWorkout(details);
        }
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingWorkouts(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const firstName = user?.name?.split(' ')[0] ?? '';
  const hasPersonals = personals.length > 0;

  return (
    <StudentShell>
      <div className="ss-page">
        <header className="ss-greeting">
          <div>
            <p className="ss-eyebrow">{todayLabel()}</p>
            <h1 className="ss-title">Olá, {firstName}</h1>
          </div>
          <div className="ss-greeting__actions">
            <NotificationBell />
            <div className="ss-greeting__avatar">{user?.name?.[0]?.toUpperCase() ?? ''}</div>
          </div>
        </header>

        <div className="ss-stats">
          <div className="ss-stat">
            <p className="ss-stat__value">{workouts.length}</p>
            <p className="ss-stat__label">treinos ativos</p>
          </div>
          <div className="ss-stat">
            <p className="ss-stat__value ss-stat__value--gold">{recordCount ?? '—'}</p>
            <p className="ss-stat__label">records</p>
          </div>
          <div className="ss-stat">
            <p className="ss-stat__value ss-stat__value--accent">{report ? `${report.streak_weeks} sem` : '—'}</p>
            <p className="ss-stat__label">sequência</p>
          </div>
          <div className="ss-stat">
            <p className="ss-stat__value">{report ? daysAgoLabel(report.days_since_last) : '—'}</p>
            <p className="ss-stat__label">último treino</p>
          </div>
        </div>

        {!isLoadingPersonals && !hasPersonals && (
          <section className="mp-empty">
            <div className="mp-empty__tile">
              <Icon name="users" size={36} />
            </div>
            <h2 className="mp-empty__title">Nenhum personal ainda</h2>
            <p className="mp-empty__text">Peça o código ao seu personal para começar a treinar.</p>
            <Link to="/codigo-personal" className="button button--primary button--lg button--full-width">
              Inserir código
            </Link>
          </section>
        )}

        {hasPersonals && (
          <>
            <section className="ss-section">
              <p className="ss-label">Seus personais</p>
              <div className="ss-chips">
                {personals.map((personal) => (
                  <button
                    key={personal.personal_id}
                    type="button"
                    className={`ss-chip ${personal.personal_id === selectedId ? 'is-active' : ''}`}
                    onClick={() => setSelectedId(personal.personal_id)}
                  >
                    {personal.name}
                  </button>
                ))}
              </div>
            </section>

            <div className="ss-columns">
              <section className="ss-list">
                <div className="ss-list__head">
                  <h2 className="ss-heading">Treinos ativos</h2>
                </div>

                {isLoadingWorkouts && <p className="vinc-status">Carregando…</p>}

                {!isLoadingWorkouts && workouts.length === 0 && (
                  <p className="empty-state">Seu personal ainda não passou nenhum treino para você.</p>
                )}

                {!isLoadingWorkouts &&
                  workouts.map((workout) => (
                    <Link key={workout.id} to={`/meus-treinos/${workout.id}`} className="ss-card">
                      <div className="ss-card__top">
                        <span className="tag">{PERIOD_LABELS[workout.period]}</span>
                        <Icon name="more" size={20} />
                      </div>
                      <p className="ss-card__name">{workout.name}</p>
                      <div className="ss-card__meta">
                        <span>
                          <Icon name="dumbbell-secondary" size={16} />
                          {workout.exercise_count} exercícios
                        </span>
                        <span>
                          <Icon name="calendar" size={16} />
                          Atualizado {formatDate(workout.updated_at)}
                        </span>
                      </div>
                    </Link>
                  ))}
              </section>

              {nextWorkout && <NextWorkoutCard workout={nextWorkout} />}
              )}
            </div>
          </>
        )}
      </div>
    </StudentShell>
  );
}
