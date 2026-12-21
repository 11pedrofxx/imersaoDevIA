const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { startServer, stopServer, api, registerStudent, registerPersonal, uniqueEmail, PASSWORD } = require('../helpers');
const MailService = require('../../src/services/mailService');
const pool = require('../../src/config/database');

const NEW_PASSWORD = 'nova-senha-456';
const mailsTo = (email) => MailService.getOutbox().filter((m) => m.to === email);
const tokenFrom = (mail) => mail.text.match(/token=([a-f0-9]{64})/)[1];
const forgot = (email) => api('POST', '/api/auth/forgot-password', { body: { email } });
const reset = (token, newPassword = NEW_PASSWORD, confirmPassword = newPassword) =>
  api('POST', '/api/auth/reset-password', { body: { token, newPassword, confirmPassword } });

describe('recuperação de senha por e-mail', () => {
  before(startServer);
  after(stopServer);
  beforeEach(() => MailService.clearOutbox());

  it('cadastro envia e-mail de boas-vindas (personal e aluno)', async () => {
    const student = await registerStudent('Maria Souza');
    const personal = await registerPersonal('Carlos Lima');
    assert.match(mailsTo(student.email)[0].subject, /Bem-vindo.*Maria/);
    assert.match(mailsTo(personal.email)[0].text, /Crie seu primeiro treino/);
  });

  it('o nome digitado no cadastro é escapado no HTML do e-mail', async () => {
    const email = uniqueEmail('xss');
    await api('POST', '/api/auth/register/student', { body: { email, password: PASSWORD, name: '<img src=x onerror=alert(1)> Ana' } });
    const html = mailsTo(email)[0].html;
    assert.equal(html.includes('<img src=x'), false);
  });

  it('pedido envia um link com token; resposta é a mesma exista ou não o e-mail', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();

    const known = await forgot(student.email);
    const unknown = await forgot(uniqueEmail('naoexiste'));
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.equal(known.body.message, unknown.body.message, 'não revela quem tem conta');

    assert.equal(mailsTo(student.email).length, 1);
    assert.equal(MailService.getOutbox().length, 1, 'nenhum e-mail para a conta inexistente');
    assert.match(mailsTo(student.email)[0].text, /redefinir-senha\?token=[a-f0-9]{64}/);
  });

  it('e-mail inválido no pedido → 400', async () => {
    assert.equal((await forgot('sem-arroba')).status, 400);
    assert.equal((await api('POST', '/api/auth/forgot-password', { body: {} })).status, 400);
  });

  it('o token redefine a senha: a antiga deixa de valer e a nova entra', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);

    const done = await reset(token);
    assert.equal(done.status, 200);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } })).status, 401);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: NEW_PASSWORD } })).status, 200);
  });

  it('o token é de uso único', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);

    assert.equal((await reset(token)).status, 200);
    const again = await reset(token, 'outra-senha-789');
    assert.equal(again.status, 400);
    assert.match(again.body.error, /inválido ou expirado/);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: NEW_PASSWORD } })).status, 200, 'a senha não mudou de novo');
  });

  it('token inexistente ou adulterado → 400', async () => {
    assert.equal((await reset('a'.repeat(64))).status, 400);
    assert.equal((await reset('lixo')).status, 400);
    assert.equal((await reset(crypto.randomBytes(32).toString('hex'))).status, 400);
  });

  it('token expirado → 400', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);

    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.execute('UPDATE password_reset_tokens SET expires_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE token_hash = ?', [hash]);

    assert.equal((await reset(token)).status, 400);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: student.email, password: PASSWORD } })).status, 200, 'senha antiga continua valendo');
  });

  it('um pedido novo invalida o link anterior', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    await forgot(student.email);
    const [first, second] = mailsTo(student.email).map(tokenFrom);

    assert.notEqual(first, second);
    assert.equal((await reset(first)).status, 400);
    assert.equal((await reset(second)).status, 200);
  });

  it('redefinir a senha invalida os outros links em aberto', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const [[row]] = await pool.execute('SELECT user_id FROM password_reset_tokens WHERE token_hash = ?', [hash]);
    await pool.execute('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))', [row.user_id, crypto.randomBytes(32).toString('hex')]);

    await reset(token);
    const [[open]] = await pool.execute('SELECT COUNT(*) AS n FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL', [row.user_id]);
    assert.equal(open.n, 0);
  });

  it('o banco guarda só o hash do token, nunca o token do e-mail', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);

    const [rows] = await pool.execute('SELECT token_hash FROM password_reset_tokens WHERE token_hash IN (?, ?)', [token, crypto.createHash('sha256').update(token).digest('hex')]);
    assert.equal(rows.length, 1);
    assert.notEqual(rows[0].token_hash, token);
  });

  it('valida a nova senha e a confirmação', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    const token = tokenFrom(mailsTo(student.email)[0]);

    assert.equal((await reset(token, 'curta', 'curta')).status, 400);
    assert.equal((await reset(token, NEW_PASSWORD, 'diferente-999')).status, 400);
    assert.equal((await api('POST', '/api/auth/reset-password', { body: { newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD } })).status, 400, 'sem token');
    assert.equal((await reset(token)).status, 200, 'o token continua utilizável depois de tentativas inválidas');
  });

  it('o link usa a URL do app configurada', async () => {
    const student = await registerStudent();
    MailService.clearOutbox();
    await forgot(student.email);
    assert.ok(mailsTo(student.email)[0].text.includes(`${MailService.appUrl()}/redefinir-senha?token=`));
  });
});
