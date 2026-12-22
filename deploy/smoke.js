#!/usr/bin/env node
/**
 * Teste de fumaça: percorre os fluxos principais contra uma instância rodando.
 * Uso: node deploy/smoke.js <URL base>   (ex.: https://app.example.com ou http://localhost:5000)
 * Opcional: SMOKE_INSECURE=1 aceita certificado autoassinado (teste local com Caddy).
 *
 * Cria usuários e um treino de teste (e-mails smoke-*@example.com). O treino é removido no fim;
 * os usuários permanecem (não há endpoint de exclusão de conta).
 */
const base = (process.argv[2] || process.env.BASE_URL || 'http://localhost:5000').replace(/\/$/, '');

if (process.env.SMOKE_INSECURE) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

let passed = 0;
let failed = 0;

function check(label, ok, extra = '') {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
}

async function call(method, path, token, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

async function main() {
  const stamp = Date.now();
  const personalEmail = `smoke-personal-${stamp}@example.com`;
  const studentEmail = `smoke-aluno-${stamp}@example.com`;

  let r = await call('GET', '/health');
  check('health check', r.status === 200 && r.body.status === 'ok', `${r.status}`);

  r = await call('POST', '/api/auth/register/personal', null, {
    email: personalEmail, password: 'senha-smoke-123', name: 'Personal Smoke', specialty: 'Teste',
  });
  check('registrar personal', r.status === 201, `${r.status} ${r.body.error ?? ''}`);

  r = await call('POST', '/api/auth/register/student', null, {
    email: studentEmail, password: 'senha-smoke-123', name: 'Aluno Smoke',
  });
  check('registrar aluno', r.status === 201, `${r.status} ${r.body.error ?? ''}`);

  r = await call('POST', '/api/auth/login', null, { email: personalEmail, password: 'senha-smoke-123' });
  check('login do personal', r.status === 200 && !!r.body.data?.accessToken, `${r.status}`);
  const personalToken = r.body.data?.accessToken;

  r = await call('POST', '/api/auth/login', null, { email: studentEmail, password: 'senha-smoke-123' });
  check('login do aluno', r.status === 200 && !!r.body.data?.accessToken, `${r.status}`);
  const studentToken = r.body.data?.accessToken;

  r = await call('POST', '/api/auth/login', null, { email: studentEmail, password: 'senha-errada-999' });
  check('login com senha errada é recusado', r.status === 401, `${r.status}`);

  r = await call('GET', '/api/workouts');
  check('rota protegida sem token → 401', r.status === 401, `${r.status}`);

  r = await call('GET', '/api/personals/my-code', personalToken);
  const code = r.body.data?.code;
  check('personal tem código', r.status === 200 && /^[A-Z0-9]{6}$/.test(code ?? ''), `${r.status}`);

  r = await call('POST', '/api/workouts', personalToken, { name: 'Treino Smoke', period: 'week', description: 'Teste de fumaça' });
  check('criar treino', r.status === 201, `${r.status} ${r.body.error ?? ''}`);
  const workoutId = r.body.data?.id;

  r = await call('POST', `/api/workouts/${workoutId}/exercises`, personalToken, { name: 'Supino reto', min_series: 3, min_reps: 10, day_index: 1 });
  check('adicionar exercício (na segunda do calendário)', r.status === 201, `${r.status} ${r.body.error ?? ''}`);

  r = await call('GET', '/api/exercise-catalog', personalToken);
  check('catálogo de exercícios carregado (com grupo Cardio)', r.status === 200 && r.body.data?.length >= 90 && r.body.data.some((i) => i.main_group === 'Cardio'), `${r.status} ${r.body.data?.length ?? 0} itens`);

  r = await call('POST', `/api/workouts/${workoutId}/exercises`, personalToken, { type: 'cardio', name: 'Esteira', duration_min: 20, cardio_moment: 'warmup', day_index: 1 });
  check('adicionar item de cardio', r.status === 201 && r.body.data?.type === 'cardio', `${r.status} ${r.body.error ?? ''}`);
  const cardioId = r.body.data?.id;

  r = await call('PATCH', `/api/exercises/${cardioId}/move`, personalToken, { direction: 'up' });
  check('reordenar: cardio sobe uma posição', r.status === 200 && r.body.data?.[0]?.id === cardioId, `${r.status} ${r.body.error ?? ''}`);

  r = await call('PATCH', `/api/workouts/${workoutId}/status`, personalToken, { status: 'active' });
  check('ativar treino', r.status === 200, `${r.status}`);

  r = await call('POST', '/api/personals/link-student', studentToken, { code });
  check('vincular aluno ao personal', r.status === 201, `${r.status} ${r.body.error ?? ''}`);

  // O aluno só vê treinos atribuídos a ele: antes da atribuição o treino não existe para ele
  r = await call('GET', '/api/personals/my-students', personalToken);
  const assignedStudentId = r.body.data?.[0]?.student_id;
  r = await call('GET', `/api/workouts/${workoutId}`, studentToken);
  check('aluno não vê o treino enquanto não for atribuído → 404', r.status === 404, `${r.status}`);

  r = await call('PUT', `/api/workouts/${workoutId}/students`, personalToken, { student_ids: [assignedStudentId] });
  check('personal atribui o treino ao aluno', r.status === 200 && r.body.data?.added === 1, `${r.status} ${r.body.error ?? ''}`);

  r = await call('POST', `/api/workouts/${workoutId}/duplicate`, personalToken, {});
  check('duplicar treino: a cópia nasce sem alunos', r.status === 201 && r.body.data?.students?.length === 0, `${r.status} ${r.body.error ?? ''}`);
  if (r.body.data?.id) await call('DELETE', `/api/workouts/${r.body.data.id}`, personalToken);

  // Desativa e reativa para gerar o aviso de treino reativado
  await call('PATCH', `/api/workouts/${workoutId}/status`, personalToken, { status: 'inactive' });
  r = await call('PATCH', `/api/workouts/${workoutId}/status`, personalToken, { status: 'active' });
  check('reativar treino', r.status === 200, `${r.status}`);

  r = await call('GET', '/api/students/my-personals', studentToken);
  const personalId = r.body.data?.[0]?.personal_id;
  check('aluno vê o personal vinculado', r.status === 200 && !!personalId, `${r.status}`);

  r = await call('GET', `/api/workouts/personal/${personalId}`, studentToken);
  check('aluno vê o treino ativo', r.status === 200 && r.body.data?.some((w) => w.id === workoutId), `${r.status}`);

  r = await call('GET', `/api/workouts/${workoutId}`, studentToken);
  check('aluno vê o cardio no treino', r.status === 200 && r.body.data?.exercises?.some((e) => e.type === 'cardio'), `${r.status}`);

  r = await call('POST', `/api/workouts/${workoutId}/execute`, studentToken);
  check('treino com calendário exige o dia → 400', r.status === 400, `${r.status} ${r.body.error ?? ''}`);

  r = await call('POST', `/api/workouts/${workoutId}/execute`, studentToken, { day: 1 });
  check('iniciar execução do dia (só musculação)', (r.status === 201 || r.status === 200) && r.body.data?.exercises?.length === 1, `${r.status} ${r.body.error ?? ''}`);
  const executionId = r.body.data?.execution?.id;
  const exerciseId = r.body.data?.exercises?.[0]?.id;

  r = await call('POST', `/api/executions/${executionId}/record`, studentToken, {
    exercise_id: exerciseId, series_done: 3, reps_done: 10, load: 20,
  });
  check('registrar série (novo record)', r.status === 201 && r.body.data?.is_new_record === true, `${r.status}`);

  r = await call('POST', `/api/executions/${executionId}/finish`, studentToken);
  check('finalizar execução', r.status === 200 && r.body.data?.exercises_completed === 1, `${r.status}`);

  r = await call('GET', '/api/records', studentToken);
  check('listar records', r.status === 200 && r.body.data?.length === 1, `${r.status}`);

  r = await call('GET', '/api/executions/history', studentToken);
  check('histórico de execuções', r.status === 200 && r.body.data?.length === 1, `${r.status}`);

  r = await call('GET', '/api/notifications', personalToken);
  check('personal recebeu aviso do vínculo e da execução', r.status === 200 && r.body.data?.items?.some((n) => n.type === 'student_linked') && r.body.data.items.some((n) => n.type === 'workout_completed'), `${r.status}`);

  r = await call('GET', '/api/notifications/unread-count', studentToken);
  check('aluno recebeu aviso de novo treino', r.status === 200 && r.body.data?.unread_count >= 1, `${r.status} ${r.body.data?.unread_count}`);

  r = await call('GET', '/api/reports/student/summary?days=30', studentToken);
  check('relatório de evolução do aluno', r.status === 200 && r.body.data?.workouts === 1 && r.body.data.weeks?.length === 12, `${r.status}`);

  r = await call('GET', '/api/reports/personal/overview?days=30', personalToken);
  check('relatório do personal com o aluno e o treino', r.status === 200 && r.body.data?.students_total >= 1 && r.body.data.workouts >= 1, `${r.status}`);

  r = await call('GET', '/api/reports/personal/overview', studentToken);
  check('aluno não acessa relatório do personal', r.status === 401 || r.status === 403, `${r.status}`);

  r = await call('GET', '/api/personals/my-students', personalToken);
  const smokeStudentId = r.body.data?.[0]?.student_id;
  r = await call('POST', `/api/personal/students/${smokeStudentId}/notes`, personalToken, { body: 'Anotação do teste de fumaça' });
  check('personal cria anotação sobre o aluno', r.status === 201, `${r.status}`);

  r = await call('GET', `/api/personal/students/${smokeStudentId}/history`, personalToken);
  check('histórico do aluno registra vínculo e anotação', r.status === 200 && r.body.data?.some((h) => h.type === 'linked') && r.body.data.some((h) => h.type === 'note_added'), `${r.status}`);

  r = await call('POST', '/api/personal/students/import', personalToken, { csv: `nome,email\nSmoke Import,smoke-import-${stamp}@example.com`, dry_run: true });
  check('importação CSV (conferência) classifica o aluno como novo', r.status === 200 && r.body.data?.summary?.new === 1, `${r.status}`);

  r = await call('GET', `/api/personal/students/${smokeStudentId}/notes`, studentToken);
  check('aluno não acessa anotações do personal', r.status === 401 || r.status === 403, `${r.status}`);

  r = await call('GET', `/api/executions/suggestions/${workoutId}`, studentToken);
  check('sugestões de meta do treino (com histórico: sugere aumentar)', r.status === 200 && Array.isArray(r.body.data) && r.body.data.length >= 1 && r.body.data[0].last_sets?.length >= 1, `${r.status}`);

  r = await call('GET', `/api/executions/suggestions/${workoutId}`, personalToken);
  check('personal não acessa as sugestões do aluno', r.status === 401 || r.status === 403, `${r.status}`);

  r = await call('GET', '/api/personals/my-code', personalToken);
  check('códigos do personal com a contagem de alunos por código', r.status === 200 && r.body.data?.history?.some((h) => h.is_active && h.students_count >= 1) && r.body.data.students_total >= 1, `${r.status}`);

  r = await call('POST', '/api/auth/forgot-password', null, { email: `smoke-inexistente-${stamp}@example.com` });
  check('recuperação de senha responde sem revelar se a conta existe', r.status === 200, `${r.status}`);

  r = await call('GET', '/api/users/profile', studentToken);
  check('perfil do aluno', r.status === 200 && r.body.data?.email === studentEmail, `${r.status}`);

  // Limpeza do treino de teste (arquiva o que tiver execução; remove se possível)
  r = await call('DELETE', `/api/workouts/${workoutId}`, personalToken);
  check('remover treino de teste (200 ou 409 se já tem execução)', r.status === 200 || r.status === 409, `${r.status}`);

  console.log(`\n${passed}/${passed + failed} checks em ${base}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('ERRO no smoke test:', err.message);
  process.exit(1);
});
