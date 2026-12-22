const Joi = require('joi');

const noteSchema = Joi.object({
  body: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Escreva a anotação',
    'string.min': 'Escreva a anotação',
    'string.max': 'A anotação deve ter no máximo 2000 caracteres',
    'any.required': 'Escreva a anotação',
  }),
});

const importSchema = Joi.object({
  csv: Joi.string().min(1).max(200000).required().messages({
    'string.empty': 'Envie um arquivo CSV com nome e e-mail',
    'string.max': 'O arquivo é grande demais (máximo 100 alunos por importação)',
    'any.required': 'Envie um arquivo CSV com nome e e-mail',
  }),
  dry_run: Joi.boolean().default(false),
});

const assignWorkoutsSchema = Joi.object({
  workout_ids: Joi.array()
    .items(Joi.number().integer().min(1))
    .unique()
    .max(500)
    .required()
    .messages({
      'any.required': 'Informe os treinos do aluno',
      'array.base': 'Treinos devem ser uma lista de ids',
      'array.unique': 'Treinos não podem repetir',
      'array.max': 'Treinos demais em uma única atribuição',
      'number.base': 'Id de treino inválido',
      'number.integer': 'Id de treino inválido',
      'number.min': 'Id de treino inválido',
    }),
});

module.exports = { noteSchema, importSchema, assignWorkoutsSchema };
