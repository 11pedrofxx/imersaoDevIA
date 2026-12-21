const User = require('../models/User');
const Student = require('../models/Student');
const Personal = require('../models/Personal');
const { hashPassword, comparePassword } = require('../utils/password');
const { NotFoundError, ValidationError } = require('../utils/errors');

/** DECIMAL chega do MySQL como string; devolve número ou null. */
function toNumberOrNull(value) {
  return value === null || value === undefined ? null : Number(value);
}

class UserService {
  /**
   * Perfil do usuário autenticado, com os dados do seu tipo.
   * Aluno: height/weight. Personal: code/specialty.
   */
  static async getProfile(userId) {
    const user = await User.findById(userId);

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    const profile = {
      id: user.id,
      email: user.email,
      name: user.name,
      type: user.type,
      email_notifications: Boolean(user.email_notifications),
      created_at: user.created_at,
    };

    if (user.type === 'student') {
      const student = await Student.findByUserId(userId);
      profile.student_id = student ? student.id : null;
      profile.height = student ? toNumberOrNull(student.height) : null;
      profile.weight = student ? toNumberOrNull(student.weight) : null;
    } else {
      const personal = await Personal.findByUserId(userId);
      profile.personal_id = personal ? personal.id : null;
      profile.code = personal ? personal.code : null;
      profile.specialty = personal ? personal.specialty : null;
    }

    return profile;
  }

  /**
   * Atualiza o perfil. Campos que não pertencem ao tipo do usuário são ignorados.
   */
  static async updateProfile(userId, data) {
    const user = await User.findById(userId);

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    const userChanges = {};
    if (data.name !== undefined) userChanges.name = data.name;
    if (data.email_notifications !== undefined) userChanges.email_notifications = data.email_notifications ? 1 : 0;

    if (Object.keys(userChanges).length > 0) {
      await User.update(userId, userChanges);
    }

    if (user.type === 'student') {
      const changes = {};
      if (data.height !== undefined) changes.height = data.height;
      if (data.weight !== undefined) changes.weight = data.weight;

      if (Object.keys(changes).length > 0) {
        const student = await Student.findByUserId(userId);
        await Student.update(student.id, changes);
      }
    } else if (data.specialty !== undefined) {
      const personal = await Personal.findByUserId(userId);
      await Personal.update(personal.id, { specialty: data.specialty || null });
    }

    return UserService.getProfile(userId);
  }

  /**
   * Troca a senha. Senha atual incorreta devolve 400 (e não 401),
   * para o cliente não confundir com token expirado.
   */
  static async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId);

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    const withHash = await User.findByEmail(user.email);
    const matches = await comparePassword(currentPassword, withHash.password_hash);

    if (!matches) {
      throw new ValidationError('Senha atual inválida');
    }

    await User.updatePassword(userId, await hashPassword(newPassword));
  }
}

module.exports = UserService;
