const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { suggestNext, defaultStep } = require('../../src/utils/progression');

const sets = (...pairs) => pairs.map(([load, reps]) => ({ load, reps }));
const base = { minSeries: 3, minReps: 10, step: null };

describe('progressão de carga', () => {
  it('sem histórico ou com progressão desligada (passo 0): sem sugestão', () => {
    assert.equal(suggestNext({ ...base, lastSets: [] }), null);
    assert.equal(suggestNext({ ...base, lastSets: undefined }), null);
    assert.equal(suggestNext({ ...base, step: 0, lastSets: sets([40, 10], [40, 10], [40, 10]) }), null);
  });

  it('bateu a meta na maior carga → aumenta pelo passo padrão (2,5 kg a partir de 20 kg)', () => {
    assert.deepEqual(suggestNext({ ...base, lastSets: sets([40, 10], [40, 10], [40, 12]) }), {
      action: 'increase', load: 42.5, reps: 10, last_load: 40, last_reps: 12,
    });
  });

  it('abaixo de 20 kg o passo padrão é 1 kg', () => {
    assert.equal(defaultStep(15), 1);
    assert.equal(defaultStep(20), 2.5);
    assert.equal(suggestNext({ ...base, lastSets: sets([15, 10], [15, 10], [15, 10]) }).load, 16);
  });

  it('usa o passo definido pelo personal', () => {
    assert.equal(suggestNext({ ...base, step: 5, lastSets: sets([40, 10], [40, 10], [40, 10]) }).load, 45);
    assert.equal(suggestNext({ ...base, step: 0.5, lastSets: sets([40, 10], [40, 10], [40, 10]) }).load, 40.5);
  });

  it('não bateu a meta → repete a carga', () => {
    assert.deepEqual(suggestNext({ ...base, lastSets: sets([40, 10], [40, 10], [40, 8]) }), {
      action: 'repeat', load: 40, reps: 10, last_load: 40, last_reps: 10,
    });
  });

  it('séries a menos que o mínimo → repete', () => {
    assert.equal(suggestNext({ ...base, lastSets: sets([40, 10], [40, 10]) }).action, 'repeat');
  });

  it('só conta séries na maior carga (aquecimento mais leve não ajuda a bater a meta)', () => {
    const r = suggestNext({ ...base, lastSets: sets([20, 15], [20, 15], [40, 10], [40, 6]) });
    assert.equal(r.action, 'repeat');
    assert.equal(r.load, 40);
    assert.equal(suggestNext({ ...base, lastSets: sets([20, 15], [40, 10], [40, 10], [40, 10]) }).action, 'increase');
  });

  it('exercício sem carga progride em repetições', () => {
    assert.deepEqual(suggestNext({ ...base, lastSets: sets([null, 12], [null, 11], [0, 10]) }), {
      action: 'increase', load: null, reps: 13, last_load: null, last_reps: 12,
    });
    assert.deepEqual(suggestNext({ ...base, lastSets: sets([null, 12], [null, 8]) }), {
      action: 'repeat', load: null, reps: 10, last_load: null, last_reps: 12,
    });
  });

  it('arredonda a soma decimal (sem 42.50000001)', () => {
    assert.equal(suggestNext({ ...base, step: 0.1, lastSets: sets([40.2, 10], [40.2, 10], [40.2, 10]) }).load, 40.3);
  });
});
