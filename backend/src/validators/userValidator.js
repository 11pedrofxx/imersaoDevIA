const Joi = require('joi');
const { changePasswordSchema } = require('./authValidator');

/**
 * Schema para atualizar o perfil.
 * name vale para todos; height/weight só para aluno; specialty só para personal.
 * Altura em metros (1.0 a 2.5) e peso em kg (30 a 300), ambos opcionais (null limpa o campo).
 */
const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).messages({
    'string.empty': 'Nome é obrigatório',
    'string.min': 'Nome deve ter mínimo 2 caracteres',
    'string.max': 'Nome deve ter máximo 255 caracteres',
  }),
  height: Joi.number().min(1).max(2.5).precision(2).allow(null).messages({
    'number.base': 'Altura deve ser um número',
    'number.min': 'Altura deve ser de no mínimo 1,00 m',
    'number.max': 'Altura deve ser de no máximo 2,50 m',
  }),
  weight: Joi.number().min(30).max(300).precision(2).allow(null).messages({
    'number.base': 'Peso deve ser um número',
    'number.min': 'Peso deve ser de no mínimo 30 kg',
    'number.max': 'Peso deve ser de no máximo 300 kg',
  }),
  email_notifications: Joi.boolean().messages({
    'boolean.base': 'Preferência de e-mail deve ser verdadeiro ou falso',
  }),
  specialty: Joi.string().trim().max(255).allow('', null).messages({
    'string.max': 'Especialidade deve ter máximo 255 caracteres',
  }),
})
  .min(1)
  .messages({ 'object.min': 'Informe ao menos um campo para atualizar' });

module.exports = { updateProfileSchema, changePasswordSchema };
