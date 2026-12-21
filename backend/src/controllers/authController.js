const AuthService = require('../services/authService');
const authValidator = require('../validators/authValidator');
const { ValidationError } = require('../utils/errors');

class AuthController {
  /**
   * POST /api/auth/register/personal
   * Registrar novo Personal Trainer
   */
  static async registerPersonal(req, res, next) {
    try {
      // Validar dados de entrada
      const { email, password, name, specialty } = authValidator.validate(
        req.body,
        authValidator.registerPersonalSchema
      );

      // Registrar personal
      const result = await AuthService.registerPersonal(email, password, name, specialty);

      res.status(201).json({
        message: 'Personal registrado com sucesso',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/register/student
   * Registrar novo Aluno
   */
  static async registerStudent(req, res, next) {
    try {
      // Validar dados de entrada
      const { email, password, name } = authValidator.validate(
        req.body,
        authValidator.registerStudentSchema
      );

      // Registrar aluno
      const result = await AuthService.registerStudent(email, password, name);

      res.status(201).json({
        message: 'Aluno registrado com sucesso',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/login
   * Login de usuário (Personal ou Aluno)
   */
  static async login(req, res, next) {
    try {
      // Validar dados de entrada
      const { email, password } = authValidator.validate(
        req.body,
        authValidator.loginSchema
      );

      // Fazer login
      const result = await AuthService.login(email, password);

      res.status(200).json({
        message: 'Login realizado com sucesso',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/refresh
   * Renovar Access Token
   */
  static async refresh(req, res, next) {
    try {
      // Validar dados de entrada
      const { refreshToken } = authValidator.validate(
        req.body,
        authValidator.refreshTokenSchema
      );

      // Renovar token
      const result = await AuthService.refreshAccessToken(refreshToken);

      res.status(200).json({
        message: 'Token renovado com sucesso',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/logout
   * Logout (opcional - pode apenas remover token no frontend)
   */
  static async logout(req, res, next) {
    try {
      // No JWT, logout é apenas remover o token no frontend
      res.status(200).json({
        message: 'Logout realizado com sucesso',
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/change-password
   * Mudar senha do usuário autenticado
   */
  static async changePassword(req, res, next) {
    try {
      // Validar dados de entrada
      const { currentPassword, newPassword } = authValidator.validate(
        req.body,
        authValidator.changePasswordSchema
      );

      // userId vem do middleware de autenticação
      const userId = req.user.userId;

      // Mudar senha
      const result = await AuthService.changePassword(userId, currentPassword, newPassword);

      if (!result) {
        throw new Error('Erro ao atualizar senha');
      }

      res.status(200).json({
        message: 'Senha alterada com sucesso',
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/forgot-password
   * Solicitar reset de senha
   */
  static async forgotPassword(req, res, next) {
    try {
      // Validar dados de entrada
      const { email } = authValidator.validate(
        req.body,
        authValidator.forgotPasswordSchema
      );

      // Envia o e-mail com o link (se a conta existir)
      await AuthService.forgotPassword(email);

      res.status(200).json({
        message: 'Se o email existe em nosso sistema, você receberá um link de reset',
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/auth/reset-password
   * Resetar senha com token
   */
  static async resetPassword(req, res, next) {
    try {
      // Validar dados de entrada
      const { token, newPassword } = authValidator.validate(
        req.body,
        authValidator.resetPasswordSchema
      );

      // Define a nova senha com o token do e-mail
      await AuthService.resetPassword(token, newPassword);

      res.status(200).json({
        message: 'Senha redefinida com sucesso',
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
