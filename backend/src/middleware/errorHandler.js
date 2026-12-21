const { AppError } = require('../utils/errors');

/**
 * Erros do body-parser (JSON malformado, corpo grande demais) são erros do cliente, não 500.
 * @returns {{status: number, error: string}|null}
 */
function clientBodyError(err) {
  if (err.type === 'entity.parse.failed') {
    return { status: 400, error: 'JSON inválido na requisição' };
  }

  if (err.type === 'entity.too.large') {
    return { status: 413, error: 'Corpo da requisição muito grande' };
  }

  return null;
}

/**
 * Middleware global de tratamento de erros
 * Deve ser o último middleware a ser registrado
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV === 'development';

  // Se for erro da aplicação, usar statusCode fornecido
  if (err instanceof AppError) {
    if (err.statusCode >= 500) console.error('❌ Erro:', err);

    return res.status(err.statusCode).json({
      error: err.message,
      status: err.statusCode,
      ...(isDev && { stack: err.stack }),
    });
  }

  const bodyError = clientBodyError(err);

  if (bodyError) {
    return res.status(bodyError.status).json({ error: bodyError.error, status: bodyError.status });
  }

  // Erro genérico/desconhecido: nunca expõe detalhes fora de desenvolvimento
  console.error('❌ Erro:', err);

  res.status(500).json({
    error: 'Erro interno do servidor',
    status: 500,
    ...(isDev && {
      message: err.message,
      stack: err.stack,
    }),
  });
}

module.exports = errorHandler;
