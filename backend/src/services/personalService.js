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
   * Código atual do personal e todos os códigos já criados (histórico para auditoria), cada um com
   * quantos alunos se vincularam por ele. `students_imported` são alunos vindos da importação CSV
   * (não usaram código) e `students_total` todos os alunos vinculados.
   */
  static async getMyCode(personalId) {
    const personal = await PersonalService.getPersonalOrFail(personalId);
    const [codes, counts] = await Promise.all([PersonalCode.findByPersonal(personalId), PersonalStudent.countByCode(personalId)]);
    const byCode = new Map(counts.map((c) => [c.code_used, c.total]));

    const history = codes.map((item) => ({
      ...item,
      is_active: item.code === personal.code,
      students_count: byCode.get(item.code) ?? 0,
    }));

    return {
      code: personal.code,
      history,
      students_total: counts.reduce((sum, c) => sum + c.total, 0),
      students_imported: byCode.get('IMPORTACAO') ?? 0,
    };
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
