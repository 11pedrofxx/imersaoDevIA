/**
 * Classe base para erros da aplicação
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Erro de Validação (400)
 */
class ValidationError extends AppError {
  constructor(message) {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

/**
 * Erro de Autenticação (401)
 */
class AuthenticationError extends AppError {
  constructor(message = 'Não autenticado') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

/**
 * Erro de Autorização (403)
 */
class AuthorizationError extends AppError {
  constructor(message = 'Sem permissão') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

/**
 * Erro de Recurso Não Encontrado (404)
 */
class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

/**
 * Erro de Conflito (409)
 */
class TooManyRequestsError extends AppError {
  constructor(message = 'Muitas requisições. Tente novamente mais tarde.') {
    super(message, 429);
    this.name = 'TooManyRequestsError';
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

/**
 * Erro Interno (500)
 */
class InternalError extends AppError {
  constructor(message = 'Erro interno do servidor') {
    super(message, 500);
    this.name = 'InternalError';
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  TooManyRequestsError,
  InternalError,
};
