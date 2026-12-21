/**
 * Progressão de carga (dupla progressão simplificada): quando o aluno bate a meta do exercício
 * (séries × repetições mínimas) na maior carga do último treino, sugere aumentar a carga;
 * se não bateu, sugere repetir a mesma carga até conseguir.
 */

/** Aumento padrão quando o personal não define: 1 kg abaixo de 20 kg, 2,5 kg a partir daí. */
function defaultStep(load) {
  return load < 20 ? 1 : 2.5;
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * @param {object} input
 * @param {number} input.minSeries
 * @param {number} input.minReps
 * @param {number|null} input.step - kg a somar; null = automático; 0 = sem sugestão
 * @param {{load: number|null, reps: number}[]} input.lastSets - séries do último treino finalizado
 * @returns {null | {action: 'increase'|'repeat', load: number|null, reps: number, last_load: number|null, last_reps: number}}
 */
function suggestNext({ minSeries, minReps, step, lastSets }) {
  if (step === 0 || !lastSets || lastSets.length === 0) return null;

  const sets = lastSets.map((s) => ({ load: Number(s.load) || 0, reps: Number(s.reps) || 0 }));
  const topLoad = Math.max(...sets.map((s) => s.load));
  const atTop = sets.filter((s) => s.load === topLoad);
  const met = atTop.filter((s) => s.reps >= minReps).length >= minSeries;
  const lastReps = Math.max(...atTop.map((s) => s.reps));

  // Sem carga (peso do corpo): a progressão é em repetições
  if (topLoad === 0) {
    return met
      ? { action: 'increase', load: null, reps: lastReps + 1, last_load: null, last_reps: lastReps }
      : { action: 'repeat', load: null, reps: minReps, last_load: null, last_reps: lastReps };
  }

  if (met) {
    return { action: 'increase', load: round2(topLoad + (step ?? defaultStep(topLoad))), reps: minReps, last_load: topLoad, last_reps: lastReps };
  }

  return { action: 'repeat', load: topLoad, reps: minReps, last_load: topLoad, last_reps: lastReps };
}

module.exports = { suggestNext, defaultStep };
