const Joi = require('joi');

/**
 * Schema para Registro de Personal
 */
const registerPersonalSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email inválido',
      'any.required': 'Email é obrigatório',
    }),
  password: Joi.string()
    .min(8)
    .required()
    .messages({
      'string.min': 'Senha deve ter mínimo 8 caracteres',
      'any.required': 'Senha é obrigatória',
    }),
  name: Joi.string()
    .min(2)
    .max(255)
    .required()
    .messages({
      'string.min': 'Nome deve ter mínimo 2 caracteres',
      'string.max': 'Nome deve ter máximo 255 caracteres',
      'any.required': 'Nome é obrigatório',
    }),
  specialty: Joi.string()
    .max(255)
    .optional()
    .messages({
      'string.max': 'Especialidade deve ter máximo 255 caracteres',
    }),
});

/**
 * Schema para Registro de Aluno
 */
const registerStudentSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email inválido',
      'any.required': 'Email é obrigatório',
    }),
  password: Joi.string()
    .min(8)
    .required()
    .messages({
      'string.min': 'Senha deve ter mínimo 8 caracteres',
      'any.required': 'Senha é obrigatória',
    }),
  name: Joi.string()
    .min(2)
    .max(255)
    .required()
    .messages({
      'string.min': 'Nome deve ter mínimo 2 caracteres',
      'string.max': 'Nome deve ter máximo 255 caracteres',
      'any.required': 'Nome é obrigatório',
    }),
});

/**
 * Schema para Login
 */
const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email inválido',
      'any.required': 'Email é obrigatório',
    }),
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Senha é obrigatória',
    }),
});

/**
 * Schema para Refresh Token
 */
const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
    .messages({
      'any.required': 'Refresh token é obrigatório',
    }),
});

/**
 * Schema para Mudar Senha
 */
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Senha atual é obrigatória',
    }),
  newPassword: Joi.string()
    .min(8)
    .required()
    .invalid(Joi.ref('currentPassword'))
    .messages({
      'string.min': 'Nova senha deve ter mínimo 8 caracteres',
      'any.required': 'Nova senha é obrigatória',
      'any.invalid': 'Nova senha deve ser diferente da senha atual',
    }),
  confirmPassword: Joi.string()
    .required()
    .valid(Joi.ref('newPassword'))
    .messages({
      'any.required': 'Confirmação de senha é obrigatória',
      'any.only': 'As senhas não conferem',
    }),
});

/**
 * Schema para Recuperar Senha (email)
 */
const forgotPasswordSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email inválido',
      'any.required': 'Email é obrigatório',
    }),
});

/**
 * Schema para Reset de Senha
 */
const resetPasswordSchema = Joi.object({
  token: Joi.string()
    .required()
    .messages({
      'any.required': 'Token é obrigatório',
    }),
  newPassword: Joi.string()
    .min(8)
    .required()
    .messages({
      'string.min': 'Nova senha deve ter mínimo 8 caracteres',
      'any.required': 'Nova senha é obrigatória',
    }),
  confirmPassword: Joi.string()
    .required()
    .valid(Joi.ref('newPassword'))
    .messages({
      'any.required': 'Confirmação de senha é obrigatória',
      'any.only': 'As senhas não conferem',
    }),
});

/**
 * Validar dados contra um schema
 * @param {object} data - Dados a validar
 * @param {object} schema - Schema Joi
 * @throws {ValidationError} Se validação falhar
 * @returns {object} Dados validados
 */
function validate(data, schema) {
  const { error, value } = schema.validate(data, { abortEarly: false });

  if (error) {
    const messages = error.details.map(d => d.message).join(', ');
    throw new Error(messages);
  }

  return value;
}

module.exports = {
  registerPersonalSchema,
  registerStudentSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  validate,
};
