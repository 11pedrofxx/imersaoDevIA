// Prova o caminho SMTP de verdade: sobe um servidor SMTP local e envia pelo nodemailer.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { SMTPServer } = require('smtp-server');

const received = [];
let server;

describe('envio por SMTP', () => {
  let MailService;

  before(async () => {
    server = new SMTPServer({
      authOptional: false,
      allowInsecureAuth: true,
      disabledCommands: ['STARTTLS'],
      onAuth(auth, session, callback) {
        if (auth.username === 'usuario' && auth.password === 'senha-smtp') return callback(null, { user: auth.username });
        return callback(new Error('Credenciais inválidas'));
      },
      onData(stream, session, callback) {
        let raw = '';
        stream.on('data', (chunk) => { raw += chunk.toString(); });
        stream.on('end', () => {
          received.push({ from: session.envelope.mailFrom.address, to: session.envelope.rcptTo.map((r) => r.address), raw });
          callback();
        });
      },
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(server.server.address().port);
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'usuario';
    process.env.SMTP_PASSWORD = 'senha-smtp';
    process.env.MAIL_FROM = 'Academia Training <avisos@exemplo.com>';

    MailService = require('../../src/services/mailService');
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('entrega o e-mail ao servidor SMTP autenticando com usuário e senha', async () => {
    const sent = await MailService.sendMail({
      to: 'maria@exemplo.com',
      subject: 'Novo treino de Carlos',
      text: 'Abra o app: https://app.exemplo.com/meus-treinos/3',
      html: '<p>Olá</p>',
    });

    assert.equal(sent, true);
    assert.equal(received.length, 1);
    assert.equal(received[0].from, 'avisos@exemplo.com');
    assert.deepEqual(received[0].to, ['maria@exemplo.com']);
    assert.match(received[0].raw, /Subject: Novo treino de Carlos/);
    assert.match(received[0].raw, /meus-treinos\/3/);
    assert.match(received[0].raw, /Content-Type: multipart\/alternative/, 'texto e HTML na mesma mensagem');
  });

  it('caracteres especiais do português chegam corretos', async () => {
    await MailService.sendMail({ to: 'a@exemplo.com', subject: 'Treino concluído — ação', text: 'Parabéns! Você concluiu o treino.' });
    const last = received[received.length - 1];
    assert.match(last.raw, /Parab[ée]ns|Parab=C3=A9ns/);
  });

  it('com o servidor fora do ar, sendMail lança erro e sendSafely devolve false sem lançar', async () => {
    await new Promise((resolve) => server.close(resolve));
    await assert.rejects(() => MailService.sendMail({ to: 'a@b.com', subject: 'x', text: 'y' }));

    const originalError = console.error;
    console.error = () => {};
    try {
      assert.equal(await MailService.sendSafely({ to: 'a@b.com', subject: 'x', text: 'y' }), false);
    } finally {
      console.error = originalError;
    }

    // reabre para o after() fechar sem erro
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  });
});
