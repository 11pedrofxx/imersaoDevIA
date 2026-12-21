const crypto = require('crypto');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const { hashPassword } = require('../utils/password');
const { ValidationError } = require('../utils/errors');
const MailService = require('./mailService');
const templates = require('./emailTemplates');

const TOKEN_MINUTES = 60;

/** O banco guarda só o hash: quem lê a tabela não consegue usar o link. */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

class PasswordResetService {
  /**
   * Pedido de redefinição. Responde igual exista ou não o e-mail (não revela quem tem conta).
   * Um pedido novo invalida os anteriores.
   */
  static async request(email) {
    const user = await User.findByEmail(email);

    if (!user) return;

    const token = crypto.randomBytes(32).toString('hex');

    await PasswordResetToken.invalidateForUser(user.id);
    await PasswordResetToken.create(user.id, hashToken(token), TOKEN_MINUTES);

    const link = `${MailService.appUrl()}/redefinir-senha?token=${token}`;

    // Não espera o envio: a resposta não pode demorar mais para quem tem conta (e revelar isso)
    MailService.sendSafely({ to: user.email, ...templates.passwordReset(user, link, TOKEN_MINUTES) });
  }

  /**
   * Gera um link de criação de senha para uma conta recém-criada por um personal (convite).
   * @returns {Promise<string>} link completo
   */
  static async issueInvite(userId, minutes) {
    const token = crypto.randomBytes(32).toString('hex');

    await PasswordResetToken.invalidateForUser(userId);
    await PasswordResetToken.create(userId, hashToken(token), minutes);

    return `${MailService.appUrl()}/redefinir-senha?token=${token}`;
  }

  /**
   * Define a nova senha com o token do e-mail. Token usado ou expirado → 400.
   */
  static async reset(token, newPassword) {
    const found = await PasswordResetToken.findValid(hashToken(token));

    if (!found) {
      throw new ValidationError('Link inválido ou expirado. Peça um novo link.');
    }

    await User.updatePassword(found.user_id, await hashPassword(newPassword));
    await PasswordResetToken.invalidateForUser(found.user_id);
  }
}

module.exports = PasswordResetService;
