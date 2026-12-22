const Joi = require('joi');

const nameField = Joi.string()
  .trim()
  .min(1)
  .max(255)
  .messages({
    'string.empty': 'Nome é obrigatório',
    'string.max': 'Nome deve ter máximo 255 caracteres',
  });

const notesField = Joi.string()
  .allow('', null)
  .max(2000)
  .messages({
    'string.max': 'Notas devem ter máximo 2000 caracteres',
  });

const seriesField = Joi.number()
  .integer()
  .min(1)
  .max(20)
  .messages({
    'number.base': 'Séries devem ser um número',
    'number.integer': 'Séries devem ser um número inteiro',
    'number.min': 'Séries devem ser entre 1 e 20',
    'number.max': 'Séries devem ser entre 1 e 20',
  });

const repsField = Joi.number()
  .integer()
  .min(1)
  .max(100)
  .messages({
    'number.base': 'Repetições devem ser um número',
    'number.integer': 'Repetições devem ser um número inteiro',
    'number.min': 'Repetições devem ser entre 1 e 100',
    'number.max': 'Repetições devem ser entre 1 e 100',
  });

const orderField = Joi.number()
  .integer()
  .min(1)
  .messages({
    'number.base': 'Ordem deve ser um número',
    'number.integer': 'Ordem deve ser um número inteiro',
    'number.min': 'Ordem deve ser maior ou igual a 1',
  });

// Dia do calendário (1-7 no semanal, 1-31 no mensal; o limite exato é checado no serviço). null = sem dia
const dayField = Joi.number()
  .integer()
  .min(1)
  .max(31)
  .allow(null)
  .messages({
    'number.base': 'Dia deve ser um número',
    'number.integer': 'Dia deve ser um número inteiro',
    'number.min': 'Dia deve ser maior ou igual a 1',
    'number.max': 'Dia deve ser menor ou igual a 31',
  });

const CARDIO_MOMENTS = ['warmup', 'post_workout', 'separate_session'];

const durationField = Joi.number()
  .integer()
  .min(1)
  .max(600)
  .messages({
    'number.base': 'Duração deve ser um número',
    'number.integer': 'Duração deve ser um número inteiro de minutos',
    'number.min': 'Duração deve ser entre 1 e 600 minutos',
    'number.max': 'Duração deve ser entre 1 e 600 minutos',
  });

const distanceField = Joi.number()
  .min(0.1)
  .max(1000)
  .precision(2)
  .allow(null)
  .messages({
    'number.base': 'Distância deve ser um número',
    'number.min': 'Distância deve ser de no mínimo 0,1 km',
    'number.max': 'Distância deve ser de no máximo 1000 km',
  });

const intensityField = Joi.string()
  .trim()
  .max(100)
  .allow('', null)
  .messages({ 'string.max': 'Intensidade deve ter máximo 100 caracteres' });

const targetHrField = Joi.number()
  .integer()
  .min(40)
  .max(230)
  .allow(null)
  .messages({
    'number.base': 'Frequência cardíaca deve ser um número',
    'number.integer': 'Frequência cardíaca deve ser um número inteiro',
    'number.min': 'Frequência cardíaca deve ser entre 40 e 230 bpm',
    'number.max': 'Frequência cardíaca deve ser entre 40 e 230 bpm',
  });

const stepField = Joi.number().min(0).max(50).precision(2).allow(null).messages({
  'number.base': 'Aumento de carga deve ser um número',
  'number.min': 'Aumento de carga deve ser entre 0 e 50 kg',
  'number.max': 'Aumento de carga deve ser entre 0 e 50 kg',
});

const momentField = Joi.string()
  .valid(...CARDIO_MOMENTS)
  .messages({ 'any.only': 'Momento deve ser: aquecimento, pós-treino ou sessão separada' });

const FORBIDDEN_IN_CARDIO = 'Séries e repetições não se aplicam a itens de cardio';
const FORBIDDEN_IN_STRENGTH = 'Campos de cardio não se aplicam a exercícios de musculação';

/**
 * Schema para adicionar exercício ou item de cardio (order opcional: se omitido, vai para o fim).
 * type = 'strength' (padrão): exige séries e repetições.
 * type = 'cardio': exige duração; name é a modalidade (Esteira, Bicicleta ergométrica...).
 */
const createExerciseSchema = Joi.object({
  type: Joi.string().valid('strength', 'cardio').default('strength'),
  name: nameField.required().messages({ 'any.required': 'Nome é obrigatório' }),
  notes: notesField.optional(),
  order: orderField.optional(),
  day_index: dayField.optional(),
  min_series: Joi.any().when('type', {
    is: 'cardio',
    then: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_CARDIO }),
    otherwise: seriesField.required().messages({ 'any.required': 'Séries são obrigatórias' }),
  }),
  min_reps: Joi.any().when('type', {
    is: 'cardio',
    then: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_CARDIO }),
    otherwise: repsField.required().messages({ 'any.required': 'Repetições são obrigatórias' }),
  }),
  progression_step: Joi.any().when('type', {
    is: 'cardio',
    then: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_CARDIO }),
    otherwise: stepField.optional(),
  }),
  duration_min: Joi.any().when('type', {
    is: 'cardio',
    then: durationField.required().messages({ 'any.required': 'Duração é obrigatória' }),
    otherwise: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_STRENGTH }),
  }),
  distance_km: Joi.any().when('type', {
    is: 'cardio',
    then: distanceField.optional(),
    otherwise: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_STRENGTH }),
  }),
  intensity: Joi.any().when('type', {
    is: 'cardio',
    then: intensityField.optional(),
    otherwise: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_STRENGTH }),
  }),
  target_hr: Joi.any().when('type', {
    is: 'cardio',
    then: targetHrField.optional(),
    otherwise: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_STRENGTH }),
  }),
  cardio_moment: Joi.any().when('type', {
    is: 'cardio',
    then: momentField.default('post_workout'),
    otherwise: Joi.forbidden().messages({ 'any.unknown': FORBIDDEN_IN_STRENGTH }),
  }),
});

/**
 * Schema para editar (campos opcionais, ao menos um). O tipo não muda depois de criado;
 * a compatibilidade dos campos com o tipo do item é checada no serviço.
 */
const updateExerciseSchema = Joi.object({
  name: nameField.optional(),
  min_series: seriesField.optional(),
  min_reps: repsField.optional(),
  progression_step: stepField.optional(),
  notes: notesField.optional(),
  order: orderField.optional(),
  day_index: dayField.optional(),
  duration_min: durationField.optional(),
  distance_km: distanceField.optional(),
  intensity: intensityField.optional(),
  target_hr: targetHrField.optional(),
  cardio_moment: momentField.optional(),
})
  .min(1)
  .messages({ 'object.min': 'Informe ao menos um campo para atualizar' });

/**
 * Schema para mover um item uma posição para cima ou para baixo
 */
const moveExerciseSchema = Joi.object({
  direction: Joi.string().valid('up', 'down').required().messages({
    'any.required': 'Direção é obrigatória',
    'any.only': 'Direção deve ser "up" ou "down"',
  }),
});

const copyDaySchema = Joi.object({
  from_day: Joi.number().integer().min(1).max(31).required().messages({
    'any.required': 'Dia de origem é obrigatório',
    'number.base': 'Dia de origem deve ser um número',
    'number.integer': 'Dia de origem deve ser um número inteiro',
    'number.min': 'Dia de origem deve ser entre 1 e 31',
    'number.max': 'Dia de origem deve ser entre 1 e 31',
  }),
  to_days: Joi.array()
    .items(Joi.number().integer().min(1).max(31))
    .unique()
    .min(1)
    .max(31)
    .required()
    .messages({
      'any.required': 'Escolha pelo menos um dia de destino',
      'array.base': 'Dias de destino devem ser uma lista',
      'array.min': 'Escolha pelo menos um dia de destino',
      'array.unique': 'Dias de destino não podem repetir',
    }),
  mode: Joi.string().valid('append', 'replace').default('append').messages({
    'any.only': 'Modo deve ser "append" (somar) ou "replace" (substituir)',
  }),
});

module.exports = {
  createExerciseSchema,
  updateExerciseSchema,
  moveExerciseSchema,
  copyDaySchema,
  CARDIO_MOMENTS,
};
