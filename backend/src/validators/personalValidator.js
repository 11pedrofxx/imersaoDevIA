const Joi = require('joi');

/**
 * Schema para vincular aluno via código do personal
 */
const linkStudentSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .length(6)
    .pattern(/^[A-Z0-9]{6}$/)
    .required()
    .messages({
      'any.required': 'Código é obrigatório',
      'string.empty': 'Código é obrigatório',
      'string.length': 'Código deve ter 6 caracteres',
      'string.pattern.base': 'Código deve conter apenas letras e números',
    }),
});

module.exports = {
  linkStudentSchema,
};
