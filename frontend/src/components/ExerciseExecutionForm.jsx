import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from './Icon';

const REST_SECONDS = 90;
const REST_STEP = 15;

function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Formulário de um exercício durante a execução (Figma: "Aluno · Execução do Treino").
 * Cada linha é uma série: carga, repetições e o check que grava a série no servidor.
 * O descanso começa depois de cada série feita e pode ser ajustado em ±15s.
 */
export function ExerciseExecutionForm({ exercise, sets, bestRecord, onChange, onAdd, onComplete }) {
  const [rest, setRest] = useState(0);

  useEffect(() => {
    if (rest <= 0) return undefined;
    const id = setInterval(() => setRest((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [rest > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleComplete = async (index) => {
    try {
      await onComplete(index);
      setRest(REST_SECONDS);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const recordLabel = bestRecord
    ? `Record ${Number(bestRecord.best_load).toLocaleString('pt-BR')} kg × ${bestRecord.best_reps}`
    : null;

  return (
    <>
      <h1 className="exec-exercise__name">{exercise.name}</h1>

      <div className="exec-tags">
        {recordLabel && <span className="exec-tag exec-tag--gold">{recordLabel}</span>}
        <span className="exec-tag">
          Mín. {exercise.min_series} × {exercise.min_reps}
        </span>
      </div>

      {exercise.notes && (
        <div className="exec-note">
          <Icon name="message" size={16} />
          <p>{exercise.notes}</p>
        </div>
      )}

      <div className="exec-table-head" aria-hidden="true">
        <span className="exec-col-serie">#</span>
        <span className="exec-col-prev">Anterior</span>
        <span className="exec-col-field">Kg</span>
        <span className="exec-col-field">Reps</span>
        <span className="exec-col-check" />
      </div>

      <ol className="exec-sets">
        {sets.map((set, index) => (
          <li key={set.serie} className={`exec-set ${set.saved ? 'is-done' : ''}`}>
            <span className="exec-set__serie">{set.serie}</span>
            <span className="exec-set__prev">—</span>
            <input
              className="exec-set__field"
              inputMode="decimal"
              aria-label={`Carga da série ${set.serie}`}
              placeholder="0"
              value={set.kg}
              disabled={set.saved}
              onChange={(e) => onChange(index, { kg: e.target.value })}
            />
            <input
              className="exec-set__field"
              inputMode="numeric"
              aria-label={`Repetições da série ${set.serie}`}
              placeholder="–"
              value={set.reps}
              disabled={set.saved}
              onChange={(e) => onChange(index, { reps: e.target.value.replace(/\D/g, '') })}
            />
            <button
              type="button"
              className="exec-set__check"
              aria-label={set.saved ? `Série ${set.serie} concluída` : `Concluir série ${set.serie}`}
              disabled={set.saved}
              onClick={() => handleComplete(index)}
            >
              <Icon name={set.saved ? 'check-dark' : 'check'} size={18} />
            </button>
          </li>
        ))}
      </ol>

      <button type="button" className="exec-add" onClick={onAdd}>
        <Icon name="plus" size={18} />
        Adicionar série
      </button>

      <div className="exec-rest">
        <span className="exec-rest__tile">
          <Icon name="clock" size={18} />
        </span>
        <div className="exec-rest__info">
          <p className="exec-rest__label">Descanso</p>
          <p className="exec-rest__time">{formatClock(rest)}</p>
        </div>
        <button
          type="button"
          className="exec-chip"
          onClick={() => setRest((r) => Math.max(0, r - REST_STEP))}
        >
          -15s
        </button>
        <button type="button" className="exec-chip" onClick={() => setRest((r) => r + REST_STEP)}>
          +15s
        </button>
      </div>
    </>
  );
}
