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

/** Alunos vinculados ao personal agora (student_id, name, email). */
async function linkedStudents(personal) {
  return (await api('GET', '/api/personals/my-students', { token: personal.token })).data;
}

/** students.id do aluno, descoberto pela lista de alunos do personal (casa pelo e-mail). */
async function studentIdOf(personal, student) {
  return (await linkedStudents(personal)).find((item) => item.email === student.email)?.student_id;
}

/** Define para quais alunos o treino vale (lista final). Devolve a resposta da API. */
async function assign(personal, workout, students) {
  const ids = [];
  for (const student of students) ids.push(await studentIdOf(personal, student));

  return api('PUT', `/api/workouts/${workout.id}/students`, { token: personal.token, body: { student_ids: ids } });
}

/**
 * Atribui o treino a todos os alunos vinculados ao personal agora.
 * Os testes que não são sobre atribuição usam isso para manter "o aluno vinculado vê o treino".
 */
async function assignToAllLinked(personal, workout) {
  const ids = (await linkedStudents(personal)).map((item) => item.student_id);

  return api('PUT', `/api/workouts/${workout.id}/students`, { token: personal.token, body: { student_ids: ids } });
}

/**
 * Vincula o aluno ao personal usando o código do personal.
 * Por padrão o aluno novo passa a receber todos os treinos que o personal já criou
 * (`assign: false` desliga, para testar a atribuição de verdade).
 */
async function link(student, personal, { assign: autoAssign = true } = {}) {
  const code = (await api('GET', '/api/personals/my-code', { token: personal.token })).data.code;
  const res = await api('POST', '/api/personals/link-student', { token: student.token, body: { code } });

  if (autoAssign && res.status < 300) {
    const workouts = (await api('GET', '/api/workouts', { token: personal.token })).data;
    for (const workout of workouts) await assignToAllLinked(personal, workout);
  }

  return res;
}

/**
 * Cria um treino (ativo) com os exercícios de musculação informados. Devolve o treino e os exercícios.
 * Por padrão atribui o treino a todos os alunos vinculados (`assign: false` deixa sem alunos).
 */
async function createWorkout(personal, { name = 'Treino Teste', exercises = [], active = true, assign: autoAssign = true } = {}) {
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

  if (autoAssign) await assignToAllLinked(personal, workout);

  return { workout, exercises: created };
}

module.exports = {
  startServer, stopServer, api, registerPersonal, registerStudent, link, createWorkout,
  assign, assignToAllLinked, linkedStudents, studentIdOf, PASSWORD, uniqueEmail,
};
