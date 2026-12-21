const { ValidationError } = require('../utils/errors');

/**
 * Valida dados com um schema Joi.
 * Campos desconhecidos são removidos (evita mass assignment).
 * @param {object} data - Dados a validar
 * @param {object} schema - Schema Joi
 * @returns {object} Valor validado
 * @throws {ValidationError}
 */
function validate(data, schema) {
  const { error, value } = schema.validate(data, { abortEarly: false, stripUnknown: true });

  if (error) {
    throw new ValidationError(error.details.map(d => d.message).join(', '));
  }

  return value;
}

/**
 * Converte um parâmetro de rota em ID inteiro positivo.
 * @param {string} raw - Valor vindo de req.params
 * @param {string} label - Nome do parâmetro para a mensagem de erro
 * @returns {number}
 * @throws {ValidationError}
 */
function parseId(raw, label = 'ID') {
  const id = Number(raw);

  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError(`${label} inválido`);
  }

  return id;
}

module.exports = { validate, parseId };
