import { formatKg } from '../constants/workout';

const SLOTS = 10;

/**
 * Gráfico das últimas tentativas de um exercício (Figma: "Gráfico · últimos 10 registros").
 * Recebe as tentativas do mais recente para o mais antigo e mostra 10 posições, da mais antiga à mais nova.
 * As posições que faltam ficam vazias à esquerda; a última barra fica em destaque.
 * @param {{attempts: {id: number, load: number|string|null}[]}} props
 */
export function RecordChart({ attempts }) {
  const chronological = [...attempts].reverse();
  const maxLoad = Math.max(1, ...chronological.map((a) => Number(a.load ?? 0)));
  const slots = Array.from({ length: SLOTS }, (_, i) => chronological[i - (SLOTS - chronological.length)] ?? null);
  const lastAttempt = chronological[chronological.length - 1];

  return (
    <div className="rec-chart" role="img" aria-label="Progressão das últimas tentativas">
      {slots.map((a, i) => {
        if (!a) return <span key={`empty-${i}`} className="rec-chart__bar is-empty" />;
        const load = Number(a.load ?? 0);
        return (
          <span
            key={a.id}
            className={`rec-chart__bar ${a === lastAttempt ? 'is-last' : ''}`}
            style={{ height: `${Math.max(12, (load / maxLoad) * 100)}%` }}
            title={formatKg(load)}
          />
        );
      })}
    </div>
  );
}
