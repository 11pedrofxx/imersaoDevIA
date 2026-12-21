const Personal = require('../models/Personal');
const PersonalCode = require('../models/PersonalCode');
const PersonalStudent = require('../models/PersonalStudent');
const StudentHistory = require('../models/StudentHistory');
const NotificationEvents = require('./notificationEvents');
const User = require('../models/User');
const CodeService = require('./codeService');
const { NotFoundError, ConflictError } = require('../utils/errors');

class PersonalService {
  /**
   * Código atual do personal e histórico (códigos antigos, para auditoria)
   */
  static async getMyCode(personalId) {
    const personal = await PersonalService.getPersonalOrFail(personalId);
    const history = await PersonalCode.findByPersonal(personalId);

    return { code: personal.code, history };
  }

  /**
   * Gerar novo código. O código anterior deixa de aceitar novos alunos,
   * mas os alunos já vinculados continuam vinculados.
   */
  static async generateNewCode(personalId) {
    const personal = await PersonalService.getPersonalOrFail(personalId);
    const newCode = await CodeService.generateUniqueCode();

    await PersonalCode.create(personal.id, newCode);
    await Personal.generateNewCode(personal.id, newCode);

    return { code: newCode, previous_code: personal.code };
  }

  /**
   * Dados públicos do personal dono do código ativo (para o aluno conferir antes de vincular)
   */
  static async lookupByCode(code) {
    const personal = await Personal.findByCode(code);

    if (!personal) {
      throw new NotFoundError('Código de personal não encontrado');
    }

    const user = await User.findById(personal.user_id);

    return { personal_id: personal.id, name: user.name, specialty: personal.specialty };
  }

  /**
   * Aluno vincula-se a um personal usando o código ativo dele.
   * Código antigo (substituído) é tratado como inexistente para novos vínculos.
   */
  static async linkStudent(studentId, code) {
    const personal = await Personal.findByCode(code);

    if (!personal) {
      throw new NotFoundError('Código de personal não encontrado');
    }

    if (await PersonalStudent.exists(personal.id, studentId)) {
      throw new ConflictError('Você já está vinculado a este personal');
    }

    const link = await PersonalStudent.create(personal.id, studentId, code);
    await StudentHistory.add(personal.id, studentId, 'linked', 'Entrou pelo código do personal');
    await NotificationEvents.studentLinked(studentId, personal.id);

    return link;
  }

  /**
   * Aluno desvincula-se de um personal
   */
  static async unlinkStudent(studentId, personalId) {
    const removed = await PersonalStudent.delete(personalId, studentId);

    if (!removed) {
      throw new NotFoundError('Vínculo não encontrado');
    }

    await StudentHistory.add(personalId, studentId, 'unlinked_by_student', 'O aluno se desvinculou');
  }

  /**
   * Lista de alunos vinculados (com o código usado em cada vínculo)
   */
  static async getMyStudents(personalId) {
    return PersonalStudent.findByPersonal(personalId);
  }

  /**
   * Personal remove um aluno
   */
  static async removeStudent(personalId, studentId) {
    const removed = await PersonalStudent.delete(personalId, studentId);

    if (!removed) {
      throw new NotFoundError('Aluno não encontrado entre seus alunos');
    }

    await StudentHistory.add(personalId, studentId, 'removed_by_personal', 'Removido pelo personal');
  }

  static async getPersonalOrFail(personalId) {
    const personal = await Personal.findById(personalId);

    if (!personal) {
      throw new NotFoundError('Personal não encontrado');
    }

    return personal;
  }
}

module.exports = PersonalService;
