/**
 * Modelos de e-mail (texto e HTML). Todo texto vindo de usuário passa por escapeHtml
 * (nomes de treino e de pessoas são digitados por usuários).
 */

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
}

function firstName(name) {
  return String(name ?? '').trim().split(/\s+/)[0] || 'por aqui';
}

/** Cartão escuro com botão verde, no mesmo estilo do app. */
function layout({ heading, paragraphs, buttonLabel, buttonUrl, footer }) {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#c9ced6">${escapeHtml(p)}</p>`)
    .join('');
  const button = buttonUrl
    ? `<p style="margin:22px 0"><a href="${escapeHtml(buttonUrl)}" style="display:inline-block;background:#c8f560;color:#0b0c0f;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:12px">${escapeHtml(buttonLabel)}</a></p>
       <p style="margin:0 0 14px;font-size:12px;color:#8a909b;word-break:break-all">Se o botão não abrir, copie este endereço: ${escapeHtml(buttonUrl)}</p>`
    : '';

  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#0b0c0f;padding:24px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:520px;margin:0 auto;background:#15171c;border:1px solid #2a2e37;border-radius:16px;padding:28px">
    <p style="margin:0 0 18px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#c8f560">Academia Training</p>
    <h1 style="margin:0 0 16px;font-size:22px;color:#f4f5f7">${escapeHtml(heading)}</h1>
    ${body}${button}
    <p style="margin:18px 0 0;font-size:12px;color:#626875">${escapeHtml(footer)}</p>
  </div></body></html>`;
}

function welcome(user, appUrl) {
  const name = firstName(user.name);
  const isPersonal = user.type === 'personal';
  const next = isPersonal
    ? 'Crie seu primeiro treino e compartilhe seu código com os alunos.'
    : 'Peça o código ao seu personal para começar a treinar.';

  return {
    subject: `Bem-vindo(a) ao Academia Training, ${name}`,
    text: `Olá, ${name}!\n\nSua conta foi criada. ${next}\n\nAbrir o app: ${appUrl}\n\nAcademia Training`,
    html: layout({
      heading: `Olá, ${name}!`,
      paragraphs: ['Sua conta foi criada com sucesso.', next],
      buttonLabel: 'Abrir o app',
      buttonUrl: appUrl,
      footer: 'Você recebeu este e-mail porque criou uma conta no Academia Training.',
    }),
  };
}

function passwordReset(user, link, minutes) {
  const name = firstName(user.name);

  return {
    subject: 'Redefinir sua senha — Academia Training',
    text: `Olá, ${name}!\n\nRecebemos um pedido para redefinir sua senha. Use o link abaixo (vale por ${minutes} minutos e só pode ser usado uma vez):\n\n${link}\n\nSe não foi você, ignore este e-mail: sua senha continua a mesma.\n\nAcademia Training`,
    html: layout({
      heading: 'Redefinir sua senha',
      paragraphs: [
        `Olá, ${name}! Recebemos um pedido para redefinir sua senha.`,
        `O link vale por ${minutes} minutos e só pode ser usado uma vez.`,
      ],
      buttonLabel: 'Criar nova senha',
      buttonUrl: link,
      footer: 'Se não foi você, ignore este e-mail: sua senha continua a mesma.',
    }),
  };
}

function newWorkout(student, personalName, workoutName, link, reactivated = false) {
  const name = firstName(student.name);
  const what = reactivated ? 'reativou o treino' : 'criou o treino';

  return {
    subject: `${reactivated ? 'Treino reativado' : 'Novo treino'} de ${personalName}: ${workoutName}`,
    text: `Olá, ${name}!\n\n${personalName} ${what} "${workoutName}". Abra o app para ver:\n\n${link}\n\nPara não receber estes avisos, desligue "E-mails de avisos" em Notificações no app.\n\nAcademia Training`,
    html: layout({
      heading: reactivated ? 'Treino reativado' : 'Novo treino disponível',
      paragraphs: [`Olá, ${name}! ${personalName} ${what} "${workoutName}".`],
      buttonLabel: 'Ver treino',
      buttonUrl: link,
      footer: 'Para não receber estes avisos, desligue "E-mails de avisos" em Notificações no app.',
    }),
  };
}

function studentInvite(student, personalName, link, days) {
  const name = firstName(student.name);

  return {
    subject: `${personalName} convidou você para o Academia Training`,
    text: `Olá, ${name}!\n\n${personalName} criou seu acesso ao Academia Training. Crie sua senha pelo link abaixo (vale por ${days} dias e só pode ser usado uma vez):\n\n${link}\n\nSe você não conhece essa pessoa, ignore este e-mail.\n\nAcademia Training`,
    html: layout({
      heading: 'Seu acesso está pronto',
      paragraphs: [
        `Olá, ${name}! ${personalName} criou seu acesso ao Academia Training.`,
        `Crie sua senha pelo botão abaixo. O link vale por ${days} dias e só pode ser usado uma vez.`,
      ],
      buttonLabel: 'Criar minha senha',
      buttonUrl: link,
      footer: 'Se você não conhece essa pessoa, ignore este e-mail.',
    }),
  };
}

function inactivityReminder(student, personalName, days, link) {
  const name = firstName(student.name);

  return {
    subject: `Que tal voltar a treinar, ${name}?`,
    text: `Olá, ${name}!\n\nFaz ${days} dias que você não registra um treino. ${personalName} deixou treinos prontos para você. Abra o app:\n\n${link}\n\nPara não receber estes avisos, desligue "E-mails de avisos" em Notificações no app.\n\nAcademia Training`,
    html: layout({
      heading: 'Sentimos sua falta por aqui',
      paragraphs: [`Olá, ${name}! Faz ${days} dias que você não registra um treino.`, `${personalName} deixou treinos prontos para você.`],
      buttonLabel: 'Ver meus treinos',
      buttonUrl: link,
      footer: 'Para não receber estes avisos, desligue "E-mails de avisos" em Notificações no app.',
    }),
  };
}

module.exports = { escapeHtml, welcome, passwordReset, newWorkout, studentInvite, inactivityReminder };
