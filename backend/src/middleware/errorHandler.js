const { AppError } = require('../utils/errors');

/**
 * Middleware global de tratamento de erros
 * Deve ser o último middleware a ser registrado
 */
function errorHandler(err, req, res, next) {
  // Log do erro
  console.error('❌ Erro:', err);

  // Se for erro da aplicação, usar statusCode fornecido
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      status: err.statusCode,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // Se for erro de validação do Joi ou similar
  if (err.message && (err.message.includes('deve') || err.message.includes('invalid'))) {
    return res.status(400).json({
      error: err.message,
      status: 400,
    });
  }

  // Erro genérico/desconhecido
  res.status(500).json({
    error: 'Erro interno do servidor',
    status: 500,
    ...(process.env.NODE_ENV === 'development' && {
      message: err.message,
      stack: err.stack,
    }),
  });
}

module.exports = errorHandler;
