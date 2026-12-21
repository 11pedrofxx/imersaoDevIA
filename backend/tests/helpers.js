/**
 * Utilitários dos testes de integração: sobe a API em uma porta aleatória, dentro do próprio processo,
 * e oferece chamadas HTTP e criação de usuários.
 *
 * Os testes de integração usam o banco configurado em DATABASE_* (ou backend/.env) e criam usuários
 * novos a cada execução. Use um banco de teste, nunca o de produção.
 */
require('dotenv').config();
process.env.NODE_ENV = process.env.NODE_ENV || 'test';

const app = require('../src/app');
const pool = require('../src/config/database');

let server;
let baseUrl;

async function startServer() {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return baseUrl;
}

async function stopServer() {
  await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
  await pool.end();
}

/**
 * Chamada HTTP à API.
 * @param {string} method
 * @param {string} path - ex.: '/api/workouts'
 * @param {object} [options]
 * @param {string} [options.token] - access token
 * @param {object} [options.body] - corpo JSON
 * @param {string} [options.rawBody] - corpo enviado como está (para testar JSON inválido)
 * @param {object} [options.headers]
 */
async function api(method, path, { token, body, rawBody, headers = {} } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: rawBody !== undefined ? rawBody : body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // resposta que não é JSON
  }

  return { status: response.status, headers: response.headers, body: json, text, data: json?.data };
}

let counter = 0;
function uniqueEmail(prefix) {
  counter += 1;
  return `${prefix}_${Date.now()}_${counter}_${Math.random().toString(36).slice(2, 6)}@example.com`;
}

const PASSWORD = 'password123';

async function registerPersonal(name = 'Personal Teste') {
  const email = uniqueEmail('personal');
  const res = await api('POST', '/api/auth/register/personal', {
    body: { email, password: PASSWORD, name, specialty: 'Musculação' },
  });
  return { email, password: PASSWORD, token: res.data.accessToken, refreshToken: res.data.refreshToken, ...res.data };
}

async function registerStudent(name = 'Aluno Teste') {
  const email = uniqueEmail('aluno');
  const res = await api('POST', '/api/auth/register/student', {
    body: { email, password: PASSWORD, name },
  });
  return { email, password: PASSWORD, token: res.data.accessToken, refreshToken: res.data.refreshToken, ...res.data };
}

/** Vincula o aluno ao personal usando o código do personal. */
async function link(student, personal) {
  const code = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;
  return api('POST', '/api/personals/link-student', { token: student.token, body: { code } });
}

/** Cria um treino (ativo) com os exercícios de musculação informados. Devolve o treino e os exercícios. */
async function createWorkout(personal, { name = 'Treino Teste', exercises = [], active = true } = {}) {
  const workout = (await api('POST', '/api/workouts', { token: personal.token, body: { name, period: 'week' } })).data;
  const created = [];

  for (const exercise of exercises) {
    const res = await api('POST', `/api/workouts/${workout.id}/exercises`, {
      token: personal.token,
      body: { min_series: 3, min_reps: 10, ...exercise },
    });
    created.push(res.data);
  }

  if (active) {
    await api('PATCH', `/api/workouts/${workout.id}/status`, { token: personal.token, body: { status: 'active' } });
  }

  return { workout, exercises: created };
}

module.exports = { startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout, PASSWORD, uniqueEmail };
