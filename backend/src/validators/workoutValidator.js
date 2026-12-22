const Joi = require('joi');

const PERIODS = ['week', 'month'];
const STATUSES = ['active', 'inactive', 'archived'];

const nameField = Joi.string()
  .trim()
  .min(1)
  .max(255)
  .messages({
    'string.empty': 'Nome é obrigatório',
    'string.max': 'Nome deve ter máximo 255 caracteres',
  });

const descriptionField = Joi.string()
  .allow('', null)
  .max(2000)
  .messages({
    'string.max': 'Descrição deve ter máximo 2000 caracteres',
  });

const periodField = Joi.string()
  .valid(...PERIODS)
  .messages({
    'any.only': "Período deve ser 'week' ou 'month'",
  });

// Mês de referência do treino mensal: 'AAAA-MM'
const referenceMonthField = Joi.string()
  .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
  .messages({
    'string.pattern.base': "Mês de referência deve estar no formato 'AAAA-MM'",
  });

/**
 * Schema para criação de treino
 */
const createWorkoutSchema = Joi.object({
  name: nameField.required().messages({ 'any.required': 'Nome é obrigatório' }),
  period: periodField.required().messages({ 'any.required': 'Período é obrigatório' }),
  reference_month: referenceMonthField.optional(),
  description: descriptionField.optional(),
});

/**
 * Schema para edição de treino (campos opcionais, ao menos um)
 */
const updateWorkoutSchema = Joi.object({
  name: nameField.optional(),
  period: periodField.optional(),
  reference_month: referenceMonthField.optional(),
  description: descriptionField.optional(),
})
  .min(1)
  .messages({ 'object.min': 'Informe ao menos um campo para atualizar' });

/**
 * Schema para mudança de status
 */
const changeStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...STATUSES)
    .required()
    .messages({
      'any.only': "Status deve ser 'active', 'inactive' ou 'archived'",
      'any.required': 'Status é obrigatório',
    }),
});

/**
 * Schema para listagem (filtro opcional por status)
 */
const listWorkoutsQuerySchema = Joi.object({
  status: Joi.string()
    .valid(...STATUSES)
    .optional()
    .messages({
      'any.only': "Status deve ser 'active', 'inactive' ou 'archived'",
    }),
});

// Alunos escolhidos: lista (pode ser vazia, para tirar todos) de ids sem repetir
const studentIdsField = Joi.array()
  .items(Joi.number().integer().min(1))
  .unique()
  .max(500)
  .messages({
    'array.base': 'Alunos devem ser uma lista de ids',
    'array.unique': 'Alunos não podem repetir',
    'array.max': 'Alunos demais em uma única atribuição',
    'number.base': 'Id de aluno inválido',
    'number.integer': 'Id de aluno inválido',
    'number.min': 'Id de aluno inválido',
  });

/**
 * Schema para atribuir o treino a alunos (lista final: quem não estiver nela deixa de receber)
 */
const assignStudentsSchema = Joi.object({
  student_ids: studentIdsField.required().messages({ 'any.required': 'Informe os alunos do treino' }),
});

/**
 * Schema para duplicar o treino (nome da cópia e alunos são opcionais)
 */
const duplicateWorkoutSchema = Joi.object({
  name: nameField.optional(),
  student_ids: studentIdsField.optional(),
});

module.exports = {
  createWorkoutSchema,
  updateWorkoutSchema,
  changeStatusSchema,
  listWorkoutsQuerySchema,
  assignStudentsSchema,
  duplicateWorkoutSchema,
};
