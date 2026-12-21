const jwt = require('jsonwebtoken');

/**
 * Segredo JWT: em produção é obrigatório (sem fallback inseguro); em desenvolvimento usa um valor padrão.
 */
function requireSecret(name, devFallback) {
  const value = process.env[name];

  if (value) return value;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} é obrigatório em produção`);
  }

  return devFallback;
}

const JWT_SECRET = requireSecret('JWT_SECRET', 'secret_key');
const JWT_REFRESH_SECRET = requireSecret('JWT_REFRESH_SECRET', 'refresh_secret_key');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * Gerar Access Token
 * @param {object} payload - Dados a serem codificados
 * @returns {string} JWT token
 */
function generateAccessToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Gerar Refresh Token
 * @param {object} payload - Dados a serem codificados
 * @returns {string} JWT token
 */
function generateRefreshToken(payload) {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
}

/**
 * Verificar Access Token
 * @param {string} token - Token a verificar
 * @returns {object} Payload decodificado
 * @throws {error} Se token inválido ou expirado
 */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    throw new Error(`Token inválido: ${err.message}`);
  }
}

/**
 * Verificar Refresh Token
 * @param {string} token - Token a verificar
 * @returns {object} Payload decodificado
 * @throws {error} Se token inválido ou expirado
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET);
  } catch (err) {
    throw new Error(`Refresh token inválido: ${err.message}`);
  }
}

/**
 * Decodificar token sem verificar (apenas ler)
 * @param {string} token - Token a decodificar
 * @returns {object} Payload decodificado
 */
function decodeToken(token) {
  return jwt.decode(token);
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
};
