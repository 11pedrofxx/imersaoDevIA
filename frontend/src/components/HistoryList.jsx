import { Icon } from './Icon';
import { dayShortName, formatDurationMinutes } from '../constants/workout';
import '../styles/calendar.css';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function monthLabel(date) {
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return (label.charAt(0).toUpperCase() + label.slice(1)).replace(' de ', ' ');
}

/**
 * Agrupa as execuções por mês, mantendo a ordem recebida (mais recente primeiro).
 */
function groupByMonth(executions) {
  const groups = [];
  executions.forEach((execution) => {
    const date = new Date(execution.executed_at);
    const label = monthLabel(date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.items.push(execution);
    } else {
      groups.push({ label, items: [execution] });
    }
  });
  return groups;
}

/**
 * Lista do histórico (Design: fase 1.10, proposta UX/UI). Cada linha é uma execução concluída.
 */
export function HistoryList({ executions }) {
  const groups = groupByMonth(executions);

  return (
    <div className="hist-list">
      {groups.map((group) => (
        <section key={group.label} className="hist-group">
          <p className="hist-group__label">{group.label}</p>
          {group.items.map((execution) => {
            const date = new Date(execution.executed_at);
            const done = Number(execution.exercises_done);
            return (
              <article key={execution.id} className="hist-card">
                <div className="hist-card__date">
                  <span className="hist-card__day">{date.getDate()}</span>
                  <span className="hist-card__weekday">{WEEKDAYS[date.getDay()]}</span>
                </div>
                <div className="hist-card__info">
                  <p className="hist-card__name">
                    {execution.workout_name}
                    {execution.day_index && (
                      <span className="hist-card__daytag">
                        {dayShortName(execution.workout_period, execution.day_index)}
                      </span>
                    )}
                  </p>
                  <p className="hist-card__meta">
                    <span>
                      <Icon name="clock" size={14} />
                      {formatDurationMinutes(execution.duration)}
                    </span>
                    <span>
                      <Icon name="dumbbell-secondary" size={14} />
                      {done} {done === 1 ? 'exercício' : 'exercícios'}
                    </span>
                  </p>
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
