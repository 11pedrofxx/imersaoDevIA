const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

// Sem SMTP_HOST: o serviço não envia e guarda em memória (fora de produção)
delete process.env.SMTP_HOST;
const MailService = require('../../src/services/mailService');

describe('serviço de e-mail (sem SMTP)', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalWarn = console.warn;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    MailService.clearOutbox();
  });
  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    console.warn = originalWarn;
  });

  it('fora de produção, guarda o e-mail na caixa de saída e não envia', async () => {
    const sent = await MailService.sendMail({ to: 'a@b.com', subject: 'Oi', text: 'corpo' });
    assert.equal(sent, false);
    assert.equal(MailService.getOutbox().length, 1);
    assert.equal(MailService.getOutbox()[0].to, 'a@b.com');
  });

  it('em produção sem SMTP, não guarda nem loga o conteúdo (pode ter link de senha)', async () => {
    process.env.NODE_ENV = 'production';
    const warnings = [];
    console.warn = (msg) => warnings.push(msg);

    const sent = await MailService.sendMail({ to: 'a@b.com', subject: 'Redefinir', text: 'token=segredo123' });
    assert.equal(sent, false);
    assert.equal(MailService.getOutbox().length, 0);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].includes('segredo123'), false);
  });

  it('sendSafely nunca lança erro', async () => {
    const ok = await MailService.sendSafely({ to: 'a@b.com', subject: 'Oi', text: 'x' });
    assert.equal(ok, false);
  });

  it('appUrl remove a barra final e tem padrão', () => {
    const original = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = 'https://app.exemplo.com/';
    assert.equal(MailService.appUrl(), 'https://app.exemplo.com');
    delete process.env.FRONTEND_URL;
    assert.equal(MailService.appUrl(), 'http://localhost:3000');
    if (original) process.env.FRONTEND_URL = original;
  });
});
