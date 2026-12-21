import '../styles/reports.css';

const OPTIONS = [7, 30, 90];

/**
 * Seletor de período dos relatórios (7, 30 ou 90 dias).
 * @param {{value: number, onChange: function}} props
 */
export function PeriodChips({ value, onChange }) {
  return (
    <div className="rep-chips" role="group" aria-label="Período do relatório">
      {OPTIONS.map((days) => (
        <button
          key={days}
          type="button"
          className={`ss-chip ${value === days ? 'is-active' : ''}`}
          aria-pressed={value === days}
          onClick={() => onChange(days)}
        >
          {days} dias
        </button>
      ))}
    </div>
  );
}
