import { Icon } from './Icon';
import {
  WEEKDAYS,
  WEEKDAYS_SHORT,
  currentMonth,
  daysInMonth,
  monthTitle,
  shiftMonth,
  weekdayOf,
} from '../constants/workout';
import '../styles/calendar.css';

/**
 * Calendário do treino: faixa de 7 dias (semanal) ou grade do mês (mensal).
 * Cada dia mostra quantos itens tem; o selecionado fica em destaque e o de hoje com borda.
 * @param {object} props
 * @param {'week'|'month'} props.period
 * @param {string} [props.referenceMonth] - 'AAAA-MM' (mensal)
 * @param {Object<number, number>} props.counts - itens por dia
 * @param {number|'none'|null} props.selected - dia selecionado ('none' = itens sem dia)
 * @param {function} props.onSelect - (dia | 'none') => void
 * @param {function} [props.onMonthChange] - ('AAAA-MM') => void; sem ele, o mês não tem setas (aluno)
 * @param {number} [props.noneCount] - itens sem dia (só o personal vê esse atalho)
 * @param {number|null} [props.today] - dia que corresponde a hoje
 * @param {string} [props.emptyLabel] - o que mostrar em dias sem item ('0' para o personal, '–' para o aluno)
 */
export function WorkoutCalendar({
  period,
  referenceMonth,
  counts,
  selected,
  onSelect,
  onMonthChange,
  noneCount = 0,
  today = null,
  emptyLabel = '0',
}) {
  const month = referenceMonth || currentMonth();

  const dayButton = (day, { name, ariaName, short }) => {
    const count = counts[day] || 0;

    return (
      <button
        key={day}
        type="button"
        className={`cal-day ${selected === day ? 'is-selected' : ''} ${today === day ? 'is-today' : ''} ${
          count === 0 ? 'is-empty' : ''
        }`}
        aria-pressed={selected === day}
        aria-label={`${ariaName}, ${count === 0 ? 'sem itens' : `${count} ${count === 1 ? 'item' : 'itens'}`}`}
        onClick={() => onSelect(day)}
      >
        {short ? <span className="cal-day__name">{name}</span> : <span className="cal-day__num">{name}</span>}
        <span className="cal-day__count">{count === 0 ? emptyLabel : count}</span>
      </button>
    );
  };

  return (
    <div className="cal">
      {period === 'month' ? (
        <>
          <div className="cal-month-bar">
            {onMonthChange ? (
              <button
                type="button"
                className="cal-arrow"
                aria-label="Mês anterior"
                onClick={() => onMonthChange(shiftMonth(month, -1))}
              >
                <Icon name="chevron-left" size={18} />
              </button>
            ) : (
              <span className="cal-arrow cal-arrow--spacer" aria-hidden="true" />
            )}
            <p className="cal-month-title" aria-live="polite">
              {monthTitle(month)}
            </p>
            {onMonthChange ? (
              <button
                type="button"
                className="cal-arrow"
                aria-label="Próximo mês"
                onClick={() => onMonthChange(shiftMonth(month, 1))}
              >
                <Icon name="chevron-right" size={18} />
              </button>
            ) : (
              <span className="cal-arrow cal-arrow--spacer" aria-hidden="true" />
            )}
          </div>

          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS_SHORT.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>

          <div className="cal-grid cal-grid--month">
            {Array.from({ length: weekdayOf(month, 1) - 1 }, (_, i) => (
              <span key={`blank-${i}`} className="cal-blank" aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth(month) }, (_, i) => {
              const day = i + 1;
              return dayButton(day, {
                name: String(day),
                ariaName: `Dia ${day}, ${WEEKDAYS[weekdayOf(month, day) - 1]}`,
                short: false,
              });
            })}
          </div>
        </>
      ) : (
        <div className="cal-grid cal-grid--week">
          {WEEKDAYS.map((fullName, index) =>
            dayButton(index + 1, { name: WEEKDAYS_SHORT[index], ariaName: fullName, short: true })
          )}
        </div>
      )}

      {noneCount > 0 && (
        <button
          type="button"
          className={`cal-none ${selected === 'none' ? 'is-selected' : ''}`}
          aria-pressed={selected === 'none'}
          onClick={() => onSelect('none')}
        >
          Sem dia definido ({noneCount})
        </button>
      )}
    </div>
  );
}
