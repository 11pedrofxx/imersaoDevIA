import '../styles/reports.css';

/**
 * Gráfico de barras simples (uma por item), no estilo do gráfico de records.
 * A última barra fica em destaque. Zero aparece como barra mínima apagada.
 * @param {object} props
 * @param {{label: string, value: number}[]} props.data
 * @param {string} props.ariaLabel - resumo para leitores de tela
 * @param {string} [props.unit] - sufixo no tooltip (ex.: 'treinos')
 * @param {string} [props.firstLabel] - texto do eixo à esquerda
 * @param {string} [props.lastLabel] - texto do eixo à direita
 */
export function BarChart({ data, ariaLabel, unit = '', firstLabel, lastLabel }) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rep-chart">
      <div className="rep-bars" role="img" aria-label={ariaLabel}>
        {data.map((item, index) => {
          const isLast = index === data.length - 1;
          return (
            <span
              key={item.label}
              className={`rep-bar ${isLast ? 'is-last' : ''} ${item.value === 0 ? 'is-empty' : ''}`}
              style={{ height: `${item.value === 0 ? 4 : Math.max(8, (item.value / max) * 100)}%` }}
              title={`${item.label}: ${item.value}${unit ? ` ${unit}` : ''}`}
            >
              {item.value > 0 && <b className="rep-bar__value">{item.value}</b>}
            </span>
          );
        })}
      </div>
      <div className="rep-axis" aria-hidden="true">
        <span>{firstLabel ?? data[0]?.label}</span>
        <span>{lastLabel ?? 'esta semana'}</span>
      </div>
    </div>
  );
}
