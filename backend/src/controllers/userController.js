const UserService = require('../services/userService');
const { updateProfileSchema, changePasswordSchema } = require('../validators/userValidator');
const { validate } = require('../validators/validate');

class UserController {
  /**
   * GET /api/users/profile
   */
  static async getProfile(req, res, next) {
    try {
      const data = await UserService.getProfile(req.user.userId);
      res.json({ message: 'Perfil encontrado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/users/profile
   */
  static async updateProfile(req, res, next) {
    try {
      const body = validate(req.body || {}, updateProfileSchema);
      const data = await UserService.updateProfile(req.user.userId, body);
      res.json({ message: 'Perfil atualizado', data });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/users/change-password
   */
  static async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = validate(req.body || {}, changePasswordSchema);
      await UserService.changePassword(req.user.userId, currentPassword, newPassword);
      res.json({ message: 'Senha alterada com sucesso' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = UserController;
