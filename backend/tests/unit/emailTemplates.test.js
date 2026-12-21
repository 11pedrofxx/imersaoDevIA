const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const templates = require('../../src/services/emailTemplates');

describe('modelos de e-mail', () => {
  it('escapeHtml neutraliza HTML e aspas', () => {
    assert.equal(templates.escapeHtml('<script>alert("x")</script> & \'y\''), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;');
    assert.equal(templates.escapeHtml(null), '');
  });

  it('boas-vindas: saudação com o primeiro nome e orientação por tipo de conta', () => {
    const student = templates.welcome({ name: 'Maria Souza', type: 'student' }, 'https://app.exemplo.com');
    assert.match(student.subject, /Maria/);
    assert.match(student.text, /código ao seu personal/);
    assert.match(student.html, /href="https:\/\/app\.exemplo\.com"/);

    const personal = templates.welcome({ name: 'Carlos Lima', type: 'personal' }, 'https://app.exemplo.com');
    assert.match(personal.text, /Crie seu primeiro treino/);
  });

  it('recuperação de senha: link no texto e no HTML, validade e aviso para ignorar', () => {
    const link = 'https://app.exemplo.com/redefinir-senha?token=abc123';
    const mail = templates.passwordReset({ name: 'Ana Costa' }, link, 60);
    assert.ok(mail.text.includes(link));
    assert.ok(mail.html.includes(`href="${link}"`));
    assert.match(mail.text, /60 minutos/);
    assert.match(mail.text, /ignore este e-mail/);
    assert.match(mail.subject, /senha/i);
  });

  it('novo treino e treino reativado têm assunto e texto diferentes', () => {
    const link = 'https://app.exemplo.com/meus-treinos/7';
    const created = templates.newWorkout({ name: 'Maria' }, 'Carlos', 'Treino A', link, false);
    const reactivated = templates.newWorkout({ name: 'Maria' }, 'Carlos', 'Treino A', link, true);
    assert.match(created.subject, /^Novo treino de Carlos: Treino A/);
    assert.match(reactivated.subject, /^Treino reativado de Carlos/);
    assert.match(created.text, /criou o treino/);
    assert.match(reactivated.text, /reativou o treino/);
    assert.ok(created.text.includes(link));
  });

  it('textos digitados por usuários são escapados no HTML (nome de treino e de pessoa)', () => {
    const mail = templates.newWorkout({ name: '<img src=x onerror=alert(1)>' }, '<b>Hack</b>', '"><script>x</script>', 'https://a.com/x?a=1&b=2', false);
    assert.equal(mail.html.includes('<script>'), false);
    assert.equal(mail.html.includes('<img src=x'), false);
    assert.equal(mail.html.includes('<b>Hack</b>'), false);
    assert.match(mail.html, /&lt;script&gt;/);
    assert.match(mail.html, /a=1&amp;b=2/, 'a URL também é escapada no atributo');
  });
});
