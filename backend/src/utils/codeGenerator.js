/**
 * Gerar código único para Personal Trainer
 * Formato: 6 caracteres alfanuméricos maiúsculos
 * Exemplo: ABC123, XYZ789
 * @returns {string} Código único
 */
function generatePersonalCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';

  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return code;
}

/**
 * Validar formato do código
 * @param {string} code - Código a validar
 * @returns {boolean} true se válido
 */
function isValidCode(code) {
  const regex = /^[A-Z0-9]{6}$/;
  return regex.test(code);
}

module.exports = {
  generatePersonalCode,
  isValidCode,
};
