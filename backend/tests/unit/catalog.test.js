const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { buildCatalog } = require('../../src/data/exerciseCatalog');

describe('catálogo de exercícios', () => {
  const catalog = buildCatalog();

  it('tem 90 itens, sem nomes repetidos (sem diferenciar maiúsculas)', () => {
    assert.equal(catalog.length, 90);
    assert.equal(new Set(catalog.map((i) => i.name.toLowerCase())).size, catalog.length);
  });

  it('mantém os 10 exercícios que já existiam no app', () => {
    const names = catalog.map((i) => i.name);
    [
      'Supino reto', 'Supino inclinado', 'Crucifixo', 'Puxada frontal', 'Remada curvada',
      'Remada unilateral', 'Desenvolvimento', 'Elevação lateral', 'Tríceps corda', 'Agachamento livre',
    ].forEach((name) => assert.ok(names.includes(name), `falta ${name}`));
  });

  it('os grupos aparecem na ordem esperada', () => {
    const groups = [...new Set(catalog.map((i) => i.main_group))];
    assert.deepEqual(groups, ['Peito', 'Costas', 'Ombros', 'Braços', 'Pernas', 'Core', 'Cardio']);
  });

  it('sort_order é sequencial e único', () => {
    assert.deepEqual(catalog.map((i) => i.sort_order), catalog.map((_, index) => index + 1));
  });

  it('cardio: 7 modalidades, tipo cardio e sem subgrupo; o resto é musculação', () => {
    const cardio = catalog.filter((i) => i.main_group === 'Cardio');
    assert.equal(cardio.length, 7);
    assert.ok(cardio.every((i) => i.type === 'cardio' && i.subgroup === null));
    assert.ok(catalog.filter((i) => i.main_group !== 'Cardio').every((i) => i.type === 'strength'));
  });

  it('subgrupos de Pernas', () => {
    const subgroups = [...new Set(catalog.filter((i) => i.main_group === 'Pernas').map((i) => i.subgroup))];
    assert.deepEqual(subgroups, ['Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha']);
  });

  it('nomes e grupos cabem nas colunas do banco', () => {
    assert.ok(catalog.every((i) => i.name.length <= 255 && i.main_group.length <= 50 && (i.subgroup ?? '').length <= 100));
  });
});
