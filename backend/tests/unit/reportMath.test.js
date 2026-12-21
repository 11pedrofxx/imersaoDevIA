const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ymd, weekStart, lastWeeks, fillWeeks, streakWeeks, daysSince, statusFromDays } = require('../../src/utils/reportMath');

// Quarta-feira, 16 de dezembro de 2026 (meio-dia local)
const WED = new Date(2026, 11, 16, 12, 0, 0);

describe('matemática dos relatórios', () => {
  it('a semana começa na segunda-feira (segunda e domingo)', () => {
    assert.equal(ymd(weekStart(WED)), '2026-12-14');
    assert.equal(ymd(weekStart(new Date(2026, 11, 14, 0, 0, 1))), '2026-12-14', 'segunda');
    assert.equal(ymd(weekStart(new Date(2026, 11, 20, 23, 59))), '2026-12-14', 'domingo pertence à semana anterior');
    assert.equal(ymd(weekStart(new Date(2026, 11, 21, 8, 0))), '2026-12-21', 'próxima segunda');
  });

  it('virada de ano: 1º de janeiro de 2027 (sexta) está na semana de 28/12', () => {
    assert.equal(ymd(weekStart(new Date(2027, 0, 1, 10))), '2026-12-28');
  });

  it('aceita a semana atual já calculada pelo banco (sem depender do relógio/fuso do app)', () => {
    assert.deepEqual(lastWeeks(3, '2026-12-14'), ['2026-11-30', '2026-12-07', '2026-12-14']);
    assert.equal(streakWeeks(['2026-12-14', '2026-12-07'], '2026-12-14'), 2);
    assert.equal(streakWeeks(['2026-12-07'], '2026-12-14'), 1, 'semana atual sem treino continua pela anterior');
    assert.equal(fillWeeks([], 2, '2026-12-14')[1].week_start, '2026-12-14');
  });

  it('lastWeeks devolve N inícios de semana, da mais antiga à atual', () => {
    const weeks = lastWeeks(4, WED);
    assert.deepEqual(weeks, ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14']);
  });

  it('fillWeeks completa semanas sem treino com zeros e converte números', () => {
    const rows = [{ week_start: '2026-12-07', workouts: '2', seconds: '5400', volume: '1200.50' }];
    const weeks = fillWeeks(rows, 3, WED);
    assert.deepEqual(weeks, [
      { week_start: '2026-11-30', workouts: 0, seconds: 0, volume: 0 },
      { week_start: '2026-12-07', workouts: 2, seconds: 5400, volume: 1200.5 },
      { week_start: '2026-12-14', workouts: 0, seconds: 0, volume: 0 },
    ]);
  });

  it('fillWeeks ignora semanas fora da janela', () => {
    const weeks = fillWeeks([{ week_start: '2020-01-06', workouts: 9 }], 3, WED);
    assert.equal(weeks.reduce((acc, w) => acc + w.workouts, 0), 0);
  });

  describe('sequência de semanas', () => {
    it('conta semanas seguidas a partir da atual', () => {
      assert.equal(streakWeeks(['2026-12-14', '2026-12-07', '2026-11-30'], WED), 3);
    });

    it('semana atual sem treino: a sequência continua pela anterior (não se perde na segunda de manhã)', () => {
      assert.equal(streakWeeks(['2026-12-07', '2026-11-30'], WED), 2);
    });

    it('uma semana sem treino no meio quebra a sequência', () => {
      assert.equal(streakWeeks(['2026-12-14', '2026-12-07', '2026-11-23'], WED), 2);
    });

    it('sem treino na semana atual nem na anterior, a sequência é zero', () => {
      assert.equal(streakWeeks(['2026-11-30', '2026-11-23'], WED), 0);
      assert.equal(streakWeeks([], WED), 0);
    });

    it('aceita Set e atravessa a virada de ano', () => {
      assert.equal(streakWeeks(new Set(['2027-01-04', '2026-12-28', '2026-12-21']), new Date(2027, 0, 6)), 3);
    });
  });

  it('daysSince: dias inteiros, null se nunca treinou, nunca negativo', () => {
    assert.equal(daysSince(null, WED), null);
    assert.equal(daysSince(new Date(2026, 11, 16, 8), WED), 0);
    assert.equal(daysSince(new Date(2026, 11, 13, 12), WED), 3);
    assert.equal(daysSince(new Date(2026, 11, 20), WED), 0);
  });

  it('situação: em dia até 7 dias, atenção até 14, parado depois (ou nunca)', () => {
    assert.equal(statusFromDays(0), 'on_track');
    assert.equal(statusFromDays(7), 'on_track');
    assert.equal(statusFromDays(8), 'attention');
    assert.equal(statusFromDays(14), 'attention');
    assert.equal(statusFromDays(15), 'stalled');
    assert.equal(statusFromDays(null), 'stalled');
  });
});
