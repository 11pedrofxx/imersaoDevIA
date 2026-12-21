const User = require('../models/User');
const Personal = require('../models/Personal');
const Student = require('../models/Student');
const PersonalCode = require('../models/PersonalCode');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { generatePersonalCode } = require('../utils/codeGenerator');
const { ValidationError, ConflictError, AuthenticationError, NotFoundError } = require('../utils/errors');

class AuthService {
  /**
   * Registrar novo Personal Trainer
   * @param {string} email - Email
   * @param {string} password - Senha (texto plano)
   * @param {string} name - Nome
   * @param {string} specialty - Especialidade (opcional)
   * @returns {Promise<object>} Personal criado com tokens
   */
  static async registerPersonal(email, password, name, specialty = null) {
    // Verificar se email já existe
    if (await User.emailExists(email)) {
      throw new ConflictError('Email já registrado');
    }

    // Hash da senha
    const passwordHash = await hashPassword(password);

    // Criar usuário
    const user = await User.create(email, passwordHash, name, 'personal');

    // Gerar código único
    let code;
    let codeExists = true;
    while (codeExists) {
      code = generatePersonalCode();
      codeExists = await Personal.codeExists(code);
    }

    // Criar personal
    const personal = await Personal.create(user.id, code, specialty);
    await PersonalCode.create(personal.id, code);

    // Gerar tokens
    const payload = { userId: user.id, type: 'personal', personalId: personal.id };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type,
      },
      personal: {
        id: personal.id,
        code: personal.code,
        specialty: personal.specialty,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Registrar novo Aluno
   * @param {string} email - Email
   * @param {string} password - Senha (texto plano)
   * @param {string} name - Nome
   * @returns {Promise<object>} Aluno criado com tokens
   */
  static async registerStudent(email, password, name) {
    // Verificar se email já existe
    if (await User.emailExists(email)) {
      throw new ConflictError('Email já registrado');
    }

    // Hash da senha
    const passwordHash = await hashPassword(password);

    // Criar usuário
    const user = await User.create(email, passwordHash, name, 'student');

    // Criar aluno
    const student = await Student.create(user.id);

    // Gerar tokens
    const payload = { userId: user.id, type: 'student', studentId: student.id };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type,
      },
      student: {
        id: student.id,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Login de usuário (Personal ou Aluno)
   * @param {string} email - Email
   * @param {string} password - Senha (texto plano)
   * @returns {Promise<object>} Tokens e dados do usuário
   */
  static async login(email, password) {
    // Buscar usuário
    const user = await User.findByEmail(email);

    if (!user) {
      throw new AuthenticationError('Email ou senha inválidos');
    }

    // Verificar senha
    const passwordMatch = await comparePassword(password, user.password_hash);

    if (!passwordMatch) {
      throw new AuthenticationError('Email ou senha inválidos');
    }

    // Buscar dados específicos (personal ou student)
    let additionalData = {};

    if (user.type === 'personal') {
      const personal = await Personal.findByUserId(user.id);
      additionalData = {
        personalId: personal.id,
        code: personal.code,
        specialty: personal.specialty,
      };
    } else if (user.type === 'student') {
      const student = await Student.findByUserId(user.id);
      additionalData = {
        studentId: student.id,
      };
    }

    // Gerar tokens
    const payload = { userId: user.id, type: user.type, ...additionalData };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type,
      },
      ...additionalData,
      accessToken,
      refreshToken,
    };
  }

  /**
   * Renovar Access Token
   * @param {string} refreshToken - Refresh token
   * @returns {Promise<object>} Novo access token e refresh token
   */
  static async refreshAccessToken(refreshToken) {
    try {
      // Verificar refresh token
      const payload = verifyRefreshToken(refreshToken);

      // Buscar usuário para verificar se ainda existe
      const user = await User.findById(payload.userId);

      if (!user) {
        throw new NotFoundError('Usuário não encontrado');
      }

      // O payload do refresh token traz iat/exp; reaproveitá-lo como está faz o jwt.sign falhar
      // (já tem "exp" e o expiresIn também). Só as informações do usuário entram nos novos tokens.
      const claims = { ...payload };
      delete claims.iat;
      delete claims.exp;

      return {
        accessToken: generateAccessToken(claims),
        refreshToken: generateRefreshToken(claims), // rotaciona: renova a janela de 7 dias
      };
    } catch (err) {
      throw new AuthenticationError('Refresh token inválido');
    }
  }

  /**
   * Mudar senha do usuário
   * @param {number} userId - ID do usuário
   * @param {string} currentPassword - Senha atual
   * @param {string} newPassword - Nova senha
   * @returns {Promise<boolean>} true se atualizado
   */
  static async changePassword(userId, currentPassword, newPassword) {
    // Buscar usuário
    const user = await User.findByEmail(
      (await User.findById(userId)).email
    );

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    // Verificar senha atual
    const passwordMatch = await comparePassword(currentPassword, user.password_hash);

    if (!passwordMatch) {
      throw new AuthenticationError('Senha atual inválida');
    }

    // Hash nova senha
    const newPasswordHash = await hashPassword(newPassword);

    // Atualizar
    return await User.updatePassword(userId, newPasswordHash);
  }

  /**
   * Solicitar reset de senha (futuro - enviar email)
   * @param {string} email - Email do usuário
   * @returns {Promise<boolean>} true se email existe
   */
  static async forgotPassword(email) {
    const user = await User.findByEmail(email);

    if (!user) {
      // Por segurança, não revelamos se email existe ou não
      return true;
    }

    // TODO: Enviar email com link de reset
    console.log(`Email de reset enviado para ${email}`);

    return true;
  }

  /**
   * Resetar senha (futuro - com token de email)
   * @param {string} token - Token do email
   * @param {string} newPassword - Nova senha
   * @returns {Promise<boolean>} true se atualizado
   */
  static async resetPassword(token, newPassword) {
    // TODO: Validar token (implementar com Redis ou DB)
    // TODO: Encontrar usuário associado ao token
    // TODO: Atualizar senha

    throw new Error('Método não implementado ainda');
  }
}

module.exports = AuthService;
