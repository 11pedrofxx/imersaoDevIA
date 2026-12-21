const crypto = require('crypto');
const Joi = require('joi');
const User = require('../models/User');
const Student = require('../models/Student');
const Personal = require('../models/Personal');
const PersonalStudent = require('../models/PersonalStudent');
const StudentHistory = require('../models/StudentHistory');
const PasswordResetService = require('./passwordResetService');
const MailService = require('./mailService');
const templates = require('./emailTemplates');
const { hashPassword } = require('../utils/password');
const { parseCsv } = require('../utils/csv');
const { ValidationError } = require('../utils/errors');

const MAX_ROWS = 100;
const INVITE_DAYS = 7;
const emailSchema = Joi.string().email({ tlds: { allow: false } }).max(255);

const HEADER_NAME = /^(nome|name|aluno)$/i;
const HEADER_EMAIL = /^(e-?mail|email)$/i;

/** Descobre as colunas pelo cabeçalho; sem cabeçalho, assume "nome, e-mail". */
function readRows(csv) {
  const parsed = parseCsv(csv);
  if (parsed.length === 0) throw new ValidationError('O arquivo está vazio');

  const first = parsed[0].cols;
  const nameCol = first.findIndex((c) => HEADER_NAME.test(c));
  const emailCol = first.findIndex((c) => HEADER_EMAIL.test(c));
  const hasHeader = nameCol !== -1 && emailCol !== -1;

  if (!hasHeader && (nameCol !== -1 || emailCol !== -1)) {
    throw new ValidationError('O cabeçalho precisa ter as colunas "nome" e "email"');
  }

  const dataRows = hasHeader ? parsed.slice(1) : parsed;
  const [n, e] = hasHeader ? [nameCol, emailCol] : [0, 1];

  if (dataRows.length === 0) throw new ValidationError('O arquivo não tem alunos (só o cabeçalho)');
  if (dataRows.length > MAX_ROWS) throw new ValidationError(`Máximo de ${MAX_ROWS} alunos por importação`);

  return dataRows.map(({ cols, line }) => ({ line, name: cols[n] ?? '', email: (cols[e] ?? '').toLowerCase() }));
}

class StudentImportService {
  /**
   * Importa alunos em lote. Só cria contas novas (convite por e-mail para o aluno criar a senha):
   * quem já tem conta não é vinculado à força, para o aluno decidir entrar pelo código do personal.
   * Com dry_run só classifica as linhas, sem gravar nada.
   */
  static async run(personalId, { csv, dry_run: dryRun }) {
    const rows = readRows(csv);
    const personal = await Personal.findById(personalId);
    const personalUser = await User.findById(personal.user_id);
    const seen = new Set();
    const result = [];

    for (const row of rows) {
      const entry = { ...row, status: 'new', reason: null };

      if (row.name.length < 2 || row.name.length > 255) {
        Object.assign(entry, { status: 'invalid', reason: 'Nome precisa ter de 2 a 255 caracteres' });
      } else if (emailSchema.validate(row.email).error) {
        Object.assign(entry, { status: 'invalid', reason: 'E-mail inválido' });
      } else if (seen.has(row.email)) {
        Object.assign(entry, { status: 'duplicate', reason: 'E-mail repetido no arquivo' });
      } else if (await User.emailExists(row.email)) {
        Object.assign(entry, { status: 'exists', reason: 'Já tem conta. Peça para entrar pelo seu código' });
      }

      seen.add(row.email);

      if (entry.status === 'new' && !dryRun) {
        try {
          await StudentImportService.createStudent(personal, personalUser, entry);
        } catch (err) {
          if (err.code === 'ER_DUP_ENTRY') {
            Object.assign(entry, { status: 'exists', reason: 'Já tem conta. Peça para entrar pelo seu código' });
          } else {
            throw err;
          }
        }
      }

      result.push(entry);
    }

    const count = (status) => result.filter((r) => r.status === status).length;

    return {
      dry_run: Boolean(dryRun),
      summary: { total: result.length, new: count('new'), exists: count('exists'), invalid: count('invalid'), duplicate: count('duplicate') },
      rows: result,
    };
  }

  static async createStudent(personal, personalUser, entry) {
    // Senha aleatória que ninguém conhece: o acesso só existe depois que o aluno cria a própria senha
    const passwordHash = await hashPassword(crypto.randomBytes(32).toString('hex'));
    const user = await User.create(entry.email, passwordHash, entry.name, 'student');
    const student = await Student.create(user.id);

    await PersonalStudent.create(personal.id, student.id, 'IMPORTACAO');
    await StudentHistory.add(personal.id, student.id, 'imported', 'Importado por arquivo CSV');

    const link = await PasswordResetService.issueInvite(user.id, INVITE_DAYS * 24 * 60);
    MailService.sendSafely({ to: user.email, ...templates.studentInvite(user, personalUser.name, link, INVITE_DAYS) });
  }
}

module.exports = StudentImportService;
