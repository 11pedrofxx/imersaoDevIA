const { TooManyRequestsError } = require('../utils/errors');

/**
 * Limitador de tentativas em memória (janela fixa), sem dependências.
 * Vale para uma única instância do backend, que é o caso do deploy atual.
 *
 * @param {object} options
 * @param {number} options.max - tentativas por janela; 0 (ou menos) desliga o limite
 * @param {number} options.windowMs - tamanho da janela em ms
 * @param {function} options.keyFn - (req) => string que identifica quem está sendo limitado
 * @param {string} [options.message]
 */
function createRateLimiter({ max, windowMs, keyFn, message = 'Muitas tentativas. Tente novamente mais tarde.' }) {
  if (!max || max <= 0) return (req, res, next) => next();

  const hits = new Map(); // chave -> { count, resetAt }

  // Limpeza periódica para o mapa não crescer sem limite (não segura o processo aberto)
  const cleanup = setInterval(() => {
    const now = Date.now();
    hits.forEach((entry, key) => {
      if (entry.resetAt <= now) hits.delete(key);
    });
  }, Math.min(windowMs, 60 * 1000));
  cleanup.unref();

  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return next(new TooManyRequestsError(message));
    }

    return next();
  };
}

/** Lê um inteiro do ambiente; usa o padrão se ausente ou inválido. */
function envInt(name, fallback) {
  const value = Number.parseInt(process.env[name], 10);
  return Number.isNaN(value) ? fallback : value;
}

const MINUTE = 60 * 1000;
const isProduction = () => process.env.NODE_ENV === 'production';

/**
 * Limitadores de autenticação. Em produção vêm ligados por padrão; fora dela ficam desligados
 * (testes e desenvolvimento criam muitos usuários), a menos que a variável seja definida.
 * Variáveis: LOGIN_RATE_LIMIT_MAX (por IP + e-mail), LOGIN_IP_RATE_LIMIT_MAX (por IP),
 * REGISTER_RATE_LIMIT_MAX (por IP, 1 hora), AUTH_RATE_LIMIT_WINDOW_MS (janela do login),
 * FORGOT_RATE_LIMIT_MAX (pedidos de redefinição por IP + e-mail, 1 hora) e RESET_RATE_LIMIT_MAX (por IP, 1 hora).
 */
function createAuthLimiters() {
  const windowMs = envInt('AUTH_RATE_LIMIT_WINDOW_MS', 15 * MINUTE);

  return {
    loginByEmail: createRateLimiter({
      max: envInt('LOGIN_RATE_LIMIT_MAX', isProduction() ? 10 : 0),
      windowMs,
      keyFn: (req) => `${req.ip}|${String(req.body?.email ?? '').toLowerCase()}`,
      message: 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
    }),
    loginByIp: createRateLimiter({
      max: envInt('LOGIN_IP_RATE_LIMIT_MAX', isProduction() ? 100 : 0),
      windowMs,
      keyFn: (req) => req.ip,
      message: 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
    }),
    forgot: createRateLimiter({
      max: envInt('FORGOT_RATE_LIMIT_MAX', isProduction() ? 5 : 0),
      windowMs: 60 * MINUTE,
      keyFn: (req) => `${req.ip}|${String(req.body?.email ?? '').toLowerCase()}`,
      message: 'Muitos pedidos de redefinição de senha. Tente novamente mais tarde.',
    }),
    reset: createRateLimiter({
      max: envInt('RESET_RATE_LIMIT_MAX', isProduction() ? 20 : 0),
      windowMs: 60 * MINUTE,
      keyFn: (req) => req.ip,
      message: 'Muitas tentativas. Tente novamente mais tarde.',
    }),
    register: createRateLimiter({
      max: envInt('REGISTER_RATE_LIMIT_MAX', isProduction() ? 20 : 0),
      windowMs: 60 * MINUTE,
      keyFn: (req) => req.ip,
      message: 'Muitos cadastros a partir deste endereço. Tente novamente mais tarde.',
    }),
  };
}

/**
 * Limitador da importação de alunos (envia e-mails de convite): por personal, 1 hora.
 * Variável: IMPORT_RATE_LIMIT_MAX (padrão 10 em produção; desligado fora dela).
 */
function createImportLimiter() {
  return createRateLimiter({
    max: envInt('IMPORT_RATE_LIMIT_MAX', isProduction() ? 10 : 0),
    windowMs: 60 * MINUTE,
    keyFn: (req) => `import|${req.user?.userId ?? req.ip}`,
    message: 'Muitas importações em pouco tempo. Tente novamente mais tarde.',
  });
}

module.exports = { createRateLimiter, createAuthLimiters, createImportLimiter };
