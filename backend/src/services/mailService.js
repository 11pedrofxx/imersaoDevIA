const nodemailer = require('nodemailer');

/**
 * Envio de e-mail.
 * - Com SMTP_HOST definido: envia por SMTP (SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD).
 * - Sem SMTP_HOST, fora de produção: não envia; guarda em memória (testes) e mostra no console (desenvolvimento).
 * - Sem SMTP_HOST em produção: não envia e avisa no log (o conteúdo não é logado: pode ter link de redefinição).
 * Remetente: MAIL_FROM.
 */
let transport = null;
let transportKind = null;
const outbox = [];

function getTransport() {
  if (transport) return transport;

  if (process.env.SMTP_HOST) {
    transportKind = 'smtp';
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    });
  } else {
    transportKind = 'none';
    transport = { sendMail: async () => ({ accepted: [] }) };
  }

  return transport;
}

/** URL pública do app, usada nos links dos e-mails. */
function appUrl() {
  return (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
}

/**
 * Envia um e-mail. Lança erro se o envio falhar.
 * @param {{to: string, subject: string, text: string, html?: string}} message
 */
async function sendMail(message) {
  const smtp = getTransport();

  if (transportKind === 'none') {
    if (process.env.NODE_ENV === 'production') {
      console.warn(`⚠️  SMTP não configurado: e-mail "${message.subject}" não foi enviado`);
    } else {
      outbox.push(message);

      if (process.env.NODE_ENV !== 'test') {
        console.log(`📧 [e-mail de desenvolvimento] Para: ${message.to} | Assunto: ${message.subject}\n${message.text}\n`);
      }
    }

    return false;
  }

  await smtp.sendMail({
    from: process.env.MAIL_FROM || 'Academia Training <no-reply@localhost>',
    ...message,
  });

  return true;
}

/**
 * Envia sem nunca lançar erro: e-mail é complemento e não pode derrubar a ação do usuário.
 * @returns {Promise<boolean>} true se enviou
 */
async function sendSafely(message) {
  try {
    return await sendMail(message);
  } catch (err) {
    console.error(`❌ Falha ao enviar e-mail "${message.subject}":`, err.message);
    return false;
  }
}

/** Para testes: e-mails que seriam enviados (sem SMTP configurado). */
function getOutbox() {
  return outbox;
}

function clearOutbox() {
  outbox.length = 0;
}

module.exports = { sendMail, sendSafely, appUrl, getOutbox, clearOutbox };
