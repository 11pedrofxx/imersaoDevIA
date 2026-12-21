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

/**
 * Schema para adicionar exercício
 * (order opcional: se omitido, vai para o fim do treino)
 */
const createExerciseSchema = Joi.object({
  name: nameField.required().messages({ 'any.required': 'Nome é obrigatório' }),
  min_series: seriesField.required().messages({ 'any.required': 'Séries são obrigatórias' }),
  min_reps: repsField.required().messages({ 'any.required': 'Repetições são obrigatórias' }),
  notes: notesField.optional(),
  order: orderField.optional(),
});

/**
 * Schema para editar exercício (campos opcionais, ao menos um)
 */
const updateExerciseSchema = Joi.object({
  name: nameField.optional(),
  min_series: seriesField.optional(),
  min_reps: repsField.optional(),
  notes: notesField.optional(),
  order: orderField.optional(),
})
  .min(1)
  .messages({ 'object.min': 'Informe ao menos um campo para atualizar' });

module.exports = {
  createExerciseSchema,
  updateExerciseSchema,
};
