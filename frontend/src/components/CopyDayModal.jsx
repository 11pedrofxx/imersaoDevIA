import { useState } from 'react';
import { FormModal } from './FormModal';
import { Button } from './Button';
import { dayOptions, dayShortName, dayLabel } from '../constants/workout';
import '../styles/copy-day.css';

/** "segunda e quarta" / "dia 3, dia 7 e dia 9" */
function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

/**
 * Copiar os exercícios de um dia para outros dias do calendário.
 * Se algum dia escolhido já tiver exercícios, pergunta se a cópia deve somar ou substituir.
 * @param {object} props
 * @param {boolean} props.open
 * @param {object} props.workout - period e reference_month do treino
 * @param {number} props.fromDay - dia de origem
 * @param {Object<number, number>} props.counts - itens por dia (countByDay)
 * @param {boolean} props.busy
 * @param {function} props.onClose
 * @param {function} props.onCopy - recebe {from_day, to_days, mode}
 */
export function CopyDayModal({ open, workout, fromDay, counts, busy = false, onClose, onCopy }) {
  const [selected, setSelected] = useState([]);
  const [asking, setAsking] = useState(false);

  // Dias de destino: todos os dias do calendário, menos o de origem
  const targets = dayOptions(workout)
    .filter((option) => option.value !== '')
    .map((option) => Number(option.value))
    .filter((day) => day !== fromDay);

  const sortedSelected = [...selected].sort((a, b) => a - b);
  const conflicts = sortedSelected.filter((day) => (counts[day] || 0) > 0);
  const sourceLabel = dayLabel(workout, fromDay);

  const toggle = (day) => {
    setSelected((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]));
  };

  const reset = () => {
    setSelected([]);
    setAsking(false);
  };

  const handleClose = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const copy = async (mode) => {
    await onCopy({ from_day: fromDay, to_days: sortedSelected, mode });
    reset();
  };

  const handleCopyClick = () => {
    if (conflicts.length > 0) setAsking(true);
    else copy('append');
  };

  const conflictNames = conflicts.map((day) => dayShortName(workout.period, day));
  const conflictVerb = conflicts.length > 1 ? 'já têm' : 'já tem';
  const conflictText = joinNames(conflictNames);
  const conflictCapitalized = conflictText.charAt(0).toUpperCase() + conflictText.slice(1);

  return (
    <FormModal open={open} title="Copiar dia para..." busy={busy} onClose={handleClose}>
      <div className="copy-day">
        <p className="copy-day__source">
          Copiar os exercícios de <strong>{sourceLabel}</strong> para:
        </p>

        {!asking && (
          <>
            <div className="copy-day__grid" role="group" aria-label="Dias de destino">
              {targets.map((day) => {
                const isOn = selected.includes(day);
                const count = counts[day] || 0;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`copy-day__chip${isOn ? ' copy-day__chip--on' : ''}`}
                    aria-pressed={isOn}
                    onClick={() => toggle(day)}
                    disabled={busy}
                  >
                    <span className="copy-day__chip-name">{dayShortName(workout.period, day)}</span>
                    {count > 0 && <span className="copy-day__chip-count">{count} já</span>}
                  </button>
                );
              })}
            </div>

            <p className="copy-day__hint">
              {selected.length === 0
                ? 'Escolha um ou mais dias.'
                : conflicts.length > 0
                  ? `${conflictCapitalized} ${conflictVerb} exercícios. Vou perguntar como copiar.`
                  : `Os dias escolhidos estão vazios: a cópia entra direto.`}
            </p>

            <div className="copy-day__actions">
              <Button variant="outline" size="sm" onClick={handleClose} disabled={busy}>
                Cancelar
              </Button>
              <Button size="sm" onClick={handleCopyClick} disabled={selected.length === 0 || busy} loading={busy}>
                Copiar
              </Button>
            </div>
          </>
        )}

        {asking && (
          <>
            <p className="copy-day__question">
              {conflictCapitalized} {conflictVerb}{' '}
              exercícios. Você quer <strong>somar</strong> a cópia aos exercícios que já estão lá, ou{' '}
              <strong>substituir</strong> esses exercícios?
            </p>
            <p className="copy-day__warn">
              Ao substituir, os exercícios antigos desses dias saem do treino e o histórico de execução deles é apagado.
            </p>

            <div className="copy-day__actions copy-day__actions--stack">
              <Button size="sm" onClick={() => copy('append')} disabled={busy} loading={busy}>
                Somar aos exercícios
              </Button>
              <Button size="sm" variant="danger" onClick={() => copy('replace')} disabled={busy}>
                Substituir os exercícios
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAsking(false)} disabled={busy}>
                Voltar
              </Button>
            </div>
          </>
        )}
      </div>
    </FormModal>
  );
}
