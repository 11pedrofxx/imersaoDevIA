const { verifyAccessToken } = require('../utils/jwt');
const { AuthenticationError } = require('../utils/errors');

/**
 * Middleware para verificar se usuário está autenticado
 * Esperado: Authorization: Bearer <token>
 */
function verifyToken(req, res, next) {
  try {
    // Obter authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AuthenticationError('Token não fornecido');
    }

    // Extrair token (formato: "Bearer <token>")
    const parts = authHeader.split(' ');

    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new AuthenticationError('Formato de token inválido');
    }

    const token = parts[1];

    // Verificar token
    const payload = verifyAccessToken(token);

    // Adicionar dados do usuário ao request
    req.user = payload;

    next();
  } catch (err) {
    next(new AuthenticationError('Token inválido ou expirado'));
  }
}

/**
 * Middleware para verificar se usuário é Personal
 */
function requirePersonal(req, res, next) {
  try {
    if (!req.user) {
      throw new AuthenticationError('Não autenticado');
    }

    if (req.user.type !== 'personal') {
      throw new AuthenticationError('Apenas Personals podem acessar este recurso');
    }

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Middleware para verificar se usuário é Aluno
 */
function requireStudent(req, res, next) {
  try {
    if (!req.user) {
      throw new AuthenticationError('Não autenticado');
    }

    if (req.user.type !== 'student') {
      throw new AuthenticationError('Apenas Alunos podem acessar este recurso');
    }

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Middleware para verificar role (tipo de usuário)
 * @param {array} allowedRoles - Array de tipos permitidos ['personal', 'student']
 */
function requireRole(allowedRoles) {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthenticationError('Não autenticado');
      }

      if (!allowedRoles.includes(req.user.type)) {
        throw new AuthenticationError('Sem permissão para acessar este recurso');
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  verifyToken,
  requirePersonal,
  requireStudent,
  requireRole,
};
