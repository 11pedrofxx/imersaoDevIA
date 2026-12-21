import { useEffect, useState } from 'react';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';
import { PeriodChips } from './PeriodChips';
import { formatDate, formatDurationMinutes, formatKg } from '../constants/workout';
import { daysAgoLabel, shortWeekLabel } from '../utils/time';
import '../styles/reports.css';

/** Variação de carga em texto: "+7,5 kg", "−2,5 kg" ou "sem variação". */
function changeText(change) {
  if (change === 0) return { text: 'sem variação desde o primeiro registro', tone: '' };
  const value = `${Math.abs(change).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
  return change > 0
    ? { text: `+${value} desde o primeiro registro`, tone: 'up' }
    : { text: `−${value} desde o primeiro registro`, tone: '' };
}

/**
 * Relatório de evolução (aluno e personal veem o mesmo, cada um com a sua fonte de dados):
 * totais do período, treinos por semana e progressão por exercício.
 * @param {object} props
 * @param {{summary: function, exercises: function, progress: function}} props.source - deve ser estável (useMemo)
 * @param {function} [props.onSummary] - recebe o resumo carregado (a página pode mostrar o cabeçalho)
 */
export function EvolutionReport({ source, onSummary }) {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [exercises, setExercises] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [progress, setProgress] = useState(null);
  const [progressError, setProgressError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    source
      .summary(days)
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        onSummary?.(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [source, days]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    source
      .exercises()
      .then((list) => {
        if (cancelled) return;
        setExercises(list);
        if (list.length > 0) setSelectedId(String(list[0].exercise_id));
      })
      .catch(() => {
        if (!cancelled) setExercises([]);
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let cancelled = false;
    setProgressError('');
    source
      .progress(selectedId)
      .then((data) => {
        if (!cancelled) setProgress(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setProgress(null);
          setProgressError(err.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source, selectedId]);

  if (error) return <p className="empty-state">{error}</p>;
  if (!summary) return <p className="vinc-status">Carregando…</p>;

  const hasWorkouts = summary.weeks.some((w) => w.workouts > 0);
  const weeksData = summary.weeks.map((w) => ({ label: `Semana de ${shortWeekLabel(w.week_start)}`, value: w.workouts }));
  const total12 = summary.weeks.reduce((acc, w) => acc + w.workouts, 0);

  return (
    <div className="rep-report">
      <PeriodChips value={days} onChange={setDays} />

      <div className="rep-tiles">
        <div className="rep-tile">
          <p className="rep-tile__value">{summary.workouts}</p>
          <p className="rep-tile__label">{summary.workouts === 1 ? 'treino concluído' : 'treinos concluídos'}</p>
        </div>
        <div className="rep-tile">
          <p className="rep-tile__value">{formatDurationMinutes(summary.seconds)}</p>
          <p className="rep-tile__label">tempo total</p>
        </div>
        <div className="rep-tile">
          <p className="rep-tile__value">{formatKg(summary.volume)}</p>
          <p className="rep-tile__label">volume levantado</p>
        </div>
        <div className="rep-tile">
          <p className="rep-tile__value rep-tile__value--gold">{summary.records}</p>
          <p className="rep-tile__label">{summary.records === 1 ? 'record batido' : 'records batidos'}</p>
        </div>
        <div className="rep-tile">
          <p className="rep-tile__value rep-tile__value--accent">
            {summary.streak_weeks} {summary.streak_weeks === 1 ? 'sem' : 'sem'}
          </p>
          <p className="rep-tile__label">sequência de semanas</p>
        </div>
        <div className="rep-tile">
          <p className="rep-tile__value">{daysAgoLabel(summary.days_since_last)}</p>
          <p className="rep-tile__label">último treino</p>
        </div>
      </div>

      <section className="rep-panel" aria-labelledby="rep-weeks">
        <div className="rep-panel__head">
          <h2 id="rep-weeks" className="rep-panel__title">Treinos por semana</h2>
          <small>últimas 12 semanas</small>
        </div>
        {hasWorkouts ? (
          <BarChart
            data={weeksData}
            unit="treinos"
            ariaLabel={`Treinos por semana nas últimas 12 semanas: ${total12} no total`}
            firstLabel={shortWeekLabel(summary.weeks[0].week_start)}
          />
        ) : (
          <p className="empty-state">Ainda sem treinos concluídos nas últimas 12 semanas.</p>
        )}
      </section>

      <section className="rep-panel" aria-labelledby="rep-progress">
        <div className="rep-panel__head">
          <h2 id="rep-progress" className="rep-panel__title">Progressão por exercício</h2>
        </div>

        {exercises !== null && exercises.length === 0 && (
          <p className="empty-state">Quando houver treinos concluídos com carga registrada, a progressão aparece aqui.</p>
        )}

        {exercises !== null && exercises.length > 0 && (
          <>
            <label className="rep-select">
              <span className="visually-hidden">Exercício</span>
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                {exercises.map((exercise) => (
                  <option key={exercise.exercise_id} value={exercise.exercise_id}>
                    {exercise.name} · {exercise.sessions} {exercise.sessions === 1 ? 'treino' : 'treinos'}
                  </option>
                ))}
              </select>
            </label>

            {progressError && <p className="empty-state">{progressError}</p>}

            {progress && (
              <>
                <LineChart
                  points={progress.sessions.map((s) => ({
                    label: formatDate(s.date),
                    value: s.max_load,
                    detail: `${formatDate(s.date)} · ${formatKg(s.max_load)} × ${s.reps_at_max}`,
                  }))}
                  ariaLabel={`Carga máxima em ${progress.exercise.name} por treino: de ${formatKg(progress.first_load)} a ${formatKg(progress.last_load)}`}
                  firstLabel={formatDate(progress.sessions[0].date).slice(0, 5)}
                  lastLabel={`${formatDate(progress.sessions[progress.sessions.length - 1].date).slice(0, 5)} · ${formatKg(progress.last_load)}`}
                />
                <p className="rep-caption">
                  Carga máxima em cada treino.{' '}
                  <span className={changeText(progress.change).tone === 'up' ? 'rep-up' : ''}>{changeText(progress.change).text}</span>.
                </p>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
