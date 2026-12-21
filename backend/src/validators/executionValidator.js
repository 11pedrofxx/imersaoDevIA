const Joi = require('joi');

/**
 * Registro de um exercício durante a execução do treino
 */
const recordExerciseSchema = Joi.object({
  exercise_id: Joi.number().integer().positive().required().messages({
    'any.required': 'Exercício é obrigatório',
    'number.base': 'Exercício inválido',
  }),
  series_done: Joi.number().integer().min(1).max(50).required().messages({
    'any.required': 'Séries realizadas são obrigatórias',
    'number.min': 'Séries realizadas deve ser no mínimo 1',
    'number.max': 'Séries realizadas deve ser no máximo 50',
  }),
  reps_done: Joi.number().integer().min(0).max(1000).required().messages({
    'any.required': 'Repetições são obrigatórias',
    'number.min': 'Repetições não podem ser negativas',
    'number.max': 'Repetições devem ser no máximo 1000',
  }),
  load: Joi.number().min(0).max(999.99).precision(2).allow(null).optional().messages({
    'number.max': 'Carga deve ser no máximo 999,99 kg',
    'number.min': 'Carga não pode ser negativa',
  }),
  notes: Joi.string().trim().max(1000).allow('', null).optional().messages({
    'string.max': 'Notas devem ter no máximo 1000 caracteres',
  }),
});

/**
 * Início da execução: `day` é o dia do calendário (obrigatório quando o treino tem dias definidos)
 */
const startExecutionSchema = Joi.object({
  day: Joi.number().integer().min(1).max(31).optional().messages({
    'number.base': 'Dia inválido',
    'number.min': 'Dia inválido',
    'number.max': 'Dia inválido',
  }),
});

module.exports = { recordExerciseSchema, startExecutionSchema };
