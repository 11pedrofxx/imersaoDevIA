const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isBetter } = require('../../src/services/recordService');

// Regra de record (UC012): prioriza a carga; em carga igual, vale mais repetições.
describe('regra de record (isBetter)', () => {
  const current = { best_load: '20.00', best_reps: 7 };

  it('sem record anterior, qualquer registro é record', () => {
    assert.equal(isBetter({ load: 5, reps_done: 1 }, null), true);
  });

  it('carga maior vence, mesmo com menos repetições', () => {
    assert.equal(isBetter({ load: 25, reps_done: 5 }, current), true);
  });

  it('carga menor perde, mesmo com mais repetições', () => {
    assert.equal(isBetter({ load: 15, reps_done: 20 }, current), false);
  });

  it('carga igual: mais repetições vence', () => {
    assert.equal(isBetter({ load: 20, reps_done: 8 }, current), true);
  });

  it('carga igual: repetições iguais ou menores não são record', () => {
    assert.equal(isBetter({ load: 20, reps_done: 7 }, current), false);
    assert.equal(isBetter({ load: 20, reps_done: 6 }, current), false);
  });

  it('carga ausente conta como zero (peso corporal)', () => {
    assert.equal(isBetter({ load: null, reps_done: 12 }, { best_load: '0.00', best_reps: 10 }), true);
    assert.equal(isBetter({ load: null, reps_done: 10 }, { best_load: '0.00', best_reps: 10 }), false);
  });
});
