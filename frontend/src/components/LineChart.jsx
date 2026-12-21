import '../styles/reports.css';

const W = 300;
const H = 120;
const PAD_X = 10;
const TOP = 12;
const BOTTOM = 100; // linha de base

/**
 * Gráfico de linha da progressão (carga máxima por treino).
 * @param {object} props
 * @param {{label: string, value: number, detail?: string}[]} props.points - do mais antigo ao mais recente
 * @param {string} props.ariaLabel
 * @param {string} props.firstLabel - eixo à esquerda
 * @param {string} props.lastLabel - eixo à direita
 */
export function LineChart({ points, ariaLabel, firstLabel, lastLabel }) {
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;

  const x = (i) => (points.length === 1 ? W / 2 : PAD_X + (i * (W - 2 * PAD_X)) / (points.length - 1));
  // Sem variação: linha no meio, em vez de colada na base
  const y = (v) => (span === 0 ? (TOP + BOTTOM) / 2 : BOTTOM - ((v - min) / span) * (BOTTOM - TOP));

  const path = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const lastIndex = points.length - 1;

  return (
    <div className="rep-line">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} preserveAspectRatio="xMidYMid meet">
        <line x1="0" y1={BOTTOM + 4} x2={W} y2={BOTTOM + 4} className="rep-line__base" />
        {points.length > 1 && <polyline points={path} className="rep-line__path" />}
        {points.map((p, i) => (
          <circle key={`${p.label}-${i}`} cx={x(i)} cy={y(p.value)} r={i === lastIndex ? 5 : 4} className={`rep-line__dot ${i === lastIndex ? 'is-last' : ''}`}>
            <title>{p.detail ?? `${p.label}: ${p.value}`}</title>
          </circle>
        ))}
      </svg>
      <div className="rep-axis" aria-hidden="true">
        <span>{firstLabel}</span>
        <span>{lastLabel}</span>
      </div>
    </div>
  );
}
