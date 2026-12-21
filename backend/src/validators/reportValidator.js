const Joi = require('joi');

/** Períodos aceitos nos relatórios, em dias. */
const PERIODS = [7, 30, 90];

const periodQuerySchema = Joi.object({
  days: Joi.number()
    .valid(...PERIODS)
    .default(30)
    .messages({
      'any.only': 'Período deve ser 7, 30 ou 90 dias',
      'number.base': 'Período deve ser 7, 30 ou 90 dias',
    }),
});

module.exports = { periodQuerySchema, PERIODS };
