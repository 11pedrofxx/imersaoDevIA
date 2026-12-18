const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * Hash de senha
 * @param {string} password - Senha em texto plano
 * @returns {Promise<string>} Senha hasheada
 */
async function hashPassword(password) {
  try {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    return await bcrypt.hash(password, salt);
  } catch (err) {
    throw new Error(`Erro ao hashear senha: ${err.message}`);
  }
}

/**
 * Comparar senha com hash
 * @param {string} password - Senha em texto plano
 * @param {string} hash - Hash da senha
 * @returns {Promise<boolean>} true se igual, false caso contrário
 */
async function comparePassword(password, hash) {
  try {
    return await bcrypt.compare(password, hash);
  } catch (err) {
    throw new Error(`Erro ao comparar senha: ${err.message}`);
  }
}

module.exports = {
  hashPassword,
  comparePassword,
};
