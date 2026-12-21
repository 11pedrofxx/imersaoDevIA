const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../../src/validators/validate');
const { ValidationError } = require('../../src/utils/errors');
const exerciseValidator = require('../../src/validators/exerciseValidator');
const { updateProfileSchema } = require('../../src/validators/userValidator');
const authValidator = require('../../src/validators/authValidator');
const { recordExerciseSchema, startExecutionSchema } = require('../../src/validators/executionValidator');
const workoutValidator = require('../../src/validators/workoutValidator');
const calendar = require('../../src/utils/calendar');

const ok = (schema, data) => validate(data, schema);
const bad = (schema, data) => assert.throws(() => validate(data, schema), ValidationError);

describe('exerciseValidator.createExerciseSchema', () => {
  const create = exerciseValidator.createExerciseSchema;

  it('musculação: padrão quando o tipo é omitido', () => {
    const value = ok(create, { name: 'Supino', min_series: 3, min_reps: 10 });
    assert.equal(value.type, 'strength');
  });

  it('musculação exige séries e reps', () => {
    bad(create, { name: 'Supino' });
    bad(create, { name: 'Supino', min_series: 3 });
  });

  it('musculação respeita as faixas (séries 1-20, reps 1-100)', () => {
    bad(create, { name: 'S', min_series: 0, min_reps: 10 });
    bad(create, { name: 'S', min_series: 21, min_reps: 10 });
    bad(create, { name: 'S', min_series: 3, min_reps: 101 });
    ok(create, { name: 'S', min_series: 20, min_reps: 100 });
  });

  it('musculação recusa campos de cardio', () => {
    bad(create, { name: 'S', min_series: 3, min_reps: 10, duration_min: 20 });
    bad(create, { name: 'S', min_series: 3, min_reps: 10, cardio_moment: 'warmup' });
  });

  it('cardio: exige duração e recusa séries/reps', () => {
    bad(create, { type: 'cardio', name: 'Esteira' });
    bad(create, { type: 'cardio', name: 'Esteira', duration_min: 20, min_series: 3 });
    bad(create, { type: 'cardio', name: 'Esteira', duration_min: 20, min_reps: 10 });
  });

  it('cardio: momento padrão é pós-treino e opcionais ficam fora', () => {
    const value = ok(create, { type: 'cardio', name: 'Esteira', duration_min: 20 });
    assert.equal(value.cardio_moment, 'post_workout');
    assert.equal(value.distance_km, undefined);
  });

  it('cardio respeita as faixas', () => {
    bad(create, { type: 'cardio', name: 'E', duration_min: 0 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 601 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, distance_km: 0 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, distance_km: 1001 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, target_hr: 39 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, target_hr: 231 });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, cardio_moment: 'noite' });
    bad(create, { type: 'cardio', name: 'E', duration_min: 20, intensity: 'x'.repeat(101) });
    ok(create, { type: 'cardio', name: 'E', duration_min: 600, distance_km: 1000, target_hr: 230, cardio_moment: 'separate_session' });
  });

  it('recusa tipo inválido e nome vazio', () => {
    bad(create, { type: 'yoga', name: 'Yoga', duration_min: 20 });
    bad(create, { name: '   ', min_series: 3, min_reps: 10 });
  });
});

describe('exerciseValidator.updateExerciseSchema e move', () => {
  it('exige ao menos um campo e não aceita trocar o tipo', () => {
    bad(exerciseValidator.updateExerciseSchema, {});
    const value = ok(exerciseValidator.updateExerciseSchema, { name: 'Novo', type: 'cardio' });
    assert.equal(value.type, undefined);
  });

  it('move aceita só up/down', () => {
    ok(exerciseValidator.moveExerciseSchema, { direction: 'up' });
    ok(exerciseValidator.moveExerciseSchema, { direction: 'down' });
    bad(exerciseValidator.moveExerciseSchema, { direction: 'lado' });
    bad(exerciseValidator.moveExerciseSchema, {});
  });
});

describe('userValidator.updateProfileSchema', () => {
  it('limites de altura e peso; null limpa o campo', () => {
    ok(updateProfileSchema, { height: 1.8, weight: 85.5 });
    ok(updateProfileSchema, { height: null, weight: null });
    bad(updateProfileSchema, { height: 0.9 });
    bad(updateProfileSchema, { height: 2.6 });
    bad(updateProfileSchema, { weight: 29 });
    bad(updateProfileSchema, { weight: 301 });
  });

  it('exige ao menos um campo e ignora campos fora do schema', () => {
    bad(updateProfileSchema, {});
    const value = ok(updateProfileSchema, { name: 'Ana', type: 'personal', email: 'x@x.com' });
    assert.deepEqual(Object.keys(value), ['name']);
  });
});

describe('authValidator (erros são ValidationError → 400)', () => {
  it('cadastro: e-mail inválido, senha curta e nome curto', () => {
    const validateAuth = (data, schema) => assert.throws(() => authValidator.validate(data, schema), ValidationError);
    validateAuth({ email: 'não-é-email', password: 'password123', name: 'Ana' }, authValidator.registerStudentSchema);
    validateAuth({ email: 'a@b.com', password: '1234567', name: 'Ana' }, authValidator.registerStudentSchema);
    validateAuth({ email: 'a@b.com', password: 'password123', name: 'A' }, authValidator.registerStudentSchema);
  });

  it('remove campos extras em vez de aceitá-los (mass assignment)', () => {
    const value = authValidator.validate(
      { email: 'a@b.com', password: 'password123', name: 'Ana', type: 'personal', code: 'HACK', role: 'admin' },
      authValidator.registerStudentSchema
    );
    assert.deepEqual(Object.keys(value).sort(), ['email', 'name', 'password']);
  });

  it('login recusa objetos no lugar de texto (injeção estilo NoSQL)', () => {
    assert.throws(
      () => authValidator.validate({ email: { $ne: null }, password: { $ne: null } }, authValidator.loginSchema),
      ValidationError
    );
  });

  it('troca de senha exige confirmação igual e nova senha diferente', () => {
    const run = (data) => assert.throws(() => authValidator.validate(data, authValidator.changePasswordSchema), ValidationError);
    run({ currentPassword: 'password123', newPassword: 'novasenha456', confirmPassword: 'outra' });
    run({ currentPassword: 'password123', newPassword: 'password123', confirmPassword: 'password123' });
    run({ currentPassword: 'password123', newPassword: 'curta', confirmPassword: 'curta' });
  });
});

describe('executionValidator.recordExerciseSchema', () => {
  it('limites de séries, reps e carga', () => {
    ok(recordExerciseSchema, { exercise_id: 1, series_done: 3, reps_done: 10, load: 20 });
    ok(recordExerciseSchema, { exercise_id: 1, series_done: 1, reps_done: 0, load: null });
    bad(recordExerciseSchema, { exercise_id: 1, series_done: 0, reps_done: 10 });
    bad(recordExerciseSchema, { exercise_id: 1, series_done: 51, reps_done: 10 });
    bad(recordExerciseSchema, { exercise_id: 1, series_done: 1, reps_done: 1001 });
    bad(recordExerciseSchema, { exercise_id: 1, series_done: 1, reps_done: 10, load: -1 });
    bad(recordExerciseSchema, { exercise_id: 1, series_done: 1, reps_done: 10, load: 1000 });
  });
});

describe('calendário: validadores e utilitários', () => {
  it('day_index aceita 1-31 e null; recusa fora disso', () => {
    const create = exerciseValidator.createExerciseSchema;
    ok(create, { name: 'S', min_series: 3, min_reps: 10, day_index: 1 });
    ok(create, { name: 'S', min_series: 3, min_reps: 10, day_index: 31 });
    ok(create, { name: 'S', min_series: 3, min_reps: 10, day_index: null });
    bad(create, { name: 'S', min_series: 3, min_reps: 10, day_index: 0 });
    bad(create, { name: 'S', min_series: 3, min_reps: 10, day_index: 32 });
    bad(create, { name: 'S', min_series: 3, min_reps: 10, day_index: 2.5 });
    ok(exerciseValidator.updateExerciseSchema, { day_index: null });
  });

  it('mês de referência no formato AAAA-MM', () => {
    ok(workoutValidator.createWorkoutSchema, { name: 'x', period: 'month', reference_month: '2026-12' });
    for (const reference_month of ['2026-13', '2026-00', '26-12', '2026-1', 'dez']) {
      bad(workoutValidator.createWorkoutSchema, { name: 'x', period: 'month', reference_month });
    }
  });

  it('startExecutionSchema: dia opcional de 1 a 31', () => {
    ok(startExecutionSchema, {});
    ok(startExecutionSchema, { day: 3 });
    bad(startExecutionSchema, { day: 0 });
    bad(startExecutionSchema, { day: 32 });
    bad(startExecutionSchema, { day: 'x' });
  });

  it('daysInMonth considera anos bissextos', () => {
    assert.equal(calendar.daysInMonth('2026-02'), 28);
    assert.equal(calendar.daysInMonth('2028-02'), 29);
    assert.equal(calendar.daysInMonth('2026-04'), 30);
    assert.equal(calendar.daysInMonth('2026-12'), 31);
  });

  it('maxDay: 7 no semanal; dias do mês no mensal', () => {
    assert.equal(calendar.maxDay({ period: 'week' }), 7);
    assert.equal(calendar.maxDay({ period: 'month', reference_month: '2026-02' }), 28);
  });

  it('assertValidDay recusa fora do intervalo com mensagem clara', () => {
    assert.throws(() => calendar.assertValidDay({ period: 'week' }, 8), /segunda.*domingo/);
    assert.throws(() => calendar.assertValidDay({ period: 'month', reference_month: '2026-02' }, 29), /28/);
    calendar.assertValidDay({ period: 'week' }, 7);
  });
});
