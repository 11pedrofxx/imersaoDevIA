/**
 * Testes de tela da Academia Training (navegador real, via playwright-core).
 * Veja o README desta pasta para rodar.
 */
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

const BASE = process.env.E2E_BASE_URL || 'http://localhost:3000';
const API = process.env.E2E_API_URL || 'http://localhost:5000/api';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const PASSWORD = 'password123';

const DESKTOP = { width: 1366, height: 768 };
const MOBILE = { width: 390, height: 844 };
const stamp = Date.now();
let counter = 0;

// ---------- API (monta os cenários) ----------
const headers = (token) => ({ 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) });

async function call(method, path, token, body) {
  const res = await fetch(`${API}${path}`, { method, headers: headers(token), body: body ? JSON.stringify(body) : undefined });
  let json = {};
  try {
    json = await res.json();
  } catch {
    // resposta sem corpo
  }
  return { status: res.status, data: json.data, error: json.error };
}

const email = (prefix) => `e2e_${prefix}${++counter}_${stamp}@example.com`;

async function register(type, name) {
  const res = await call('POST', `/auth/register/${type}`, null, { email: email(type[0]), password: PASSWORD, name, specialty: type === 'personal' ? 'Musculação' : undefined });
  assert.equal(res.status, 201, `registro de ${type}: ${res.error}`);
  return res.data;
}

async function newPersonal(name = 'Carlos Lima') {
  const personal = await register('personal', name);
  personal.code = (await call('GET', '/personals/my-code', personal.accessToken)).data.code;
  return personal;
}

async function newLinkedStudent(personal, name) {
  const student = await register('student', name);
  await call('POST', '/personals/link-student', student.accessToken, { code: personal.code });
  const list = (await call('GET', '/personals/my-students', personal.accessToken)).data;
  student.studentId = list.find((item) => item.name === name).student_id;
  return student;
}

async function newWorkout(personal, name, items = [['Supino reto', 1]], students = []) {
  const workout = (await call('POST', '/workouts', personal.accessToken, { name, period: 'week' })).data;
  workout.items = [];
  for (const [itemName, day] of items) {
    workout.items.push((await call('POST', `/workouts/${workout.id}/exercises`, personal.accessToken, { name: itemName, min_series: 3, min_reps: 10, day_index: day })).data);
  }
  if (students.length) await call('PUT', `/workouts/${workout.id}/students`, personal.accessToken, { student_ids: students.map((s) => s.studentId) });
  return workout;
}

const countsByDay = async (personal, workout) => {
  const items = (await call('GET', `/workouts/${workout.id}/exercises`, personal.accessToken)).data;
  return items.reduce((acc, item) => ({ ...acc, [item.day_index]: (acc[item.day_index] || 0) + 1 }), {});
};

// ---------- navegador ----------
let browser;

/** Abre uma página já logada como `user`; devolve também os problemas que aparecerem (erros de JS, HTTP >= 400). */
async function withPage(user, viewport, fn) {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 });
  await context.addInitScript(
    ([access, refresh, profile]) => {
      localStorage.setItem('accessToken', access);
      localStorage.setItem('refreshToken', refresh);
      localStorage.setItem('user', profile);
    },
    [user.accessToken, user.refreshToken, JSON.stringify(user.user)]
  );
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(`JS: ${error.message}`));
  page.on('console', (message) => {
    // 4xx de API aparecem também como "console error" do navegador; os testes que esperam 4xx não usam `problems`
    if (message.type() === 'error' && !/status of 4\d\d/.test(message.text())) problems.push(`console: ${message.text().slice(0, 140)}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(API)) problems.push(`HTTP ${response.status()} ${response.url().replace(API, '')}`);
  });

  try {
    return await fn(page, problems);
  } finally {
    await context.close();
  }
}

const open = (page, route) => page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
const toast = (page, text) => page.waitForSelector(`[role=status]:has-text("${text}")`);

// ---------- mini runner ----------
const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// ---------- testes ----------
test('todas as telas dos dois perfis abrem sem erro, redirecionamento ou rolagem horizontal (desktop e mobile)', async () => {
  const personal = await newPersonal();
  const maria = await newLinkedStudent(personal, 'Maria Souza');
  const workout = await newWorkout(personal, 'Treino A', [['Supino reto', 1], ['Remada curvada', 1], ['Agachamento', 2]], [maria]);
  const execution = (await call('POST', `/workouts/${workout.id}/execute`, maria.accessToken, { day: 1 })).data;
  for (const item of workout.items.slice(0, 2)) {
    await call('POST', `/executions/${execution.execution.id}/record`, maria.accessToken, { exercise_id: item.id, series_done: 1, reps_done: 10, load: 40 });
  }
  await call('POST', `/executions/${execution.execution.id}/finish`, maria.accessToken, {});

  const personalRoutes = ['/dashboard', '/treinos/novo', `/treinos/${workout.id}`, '/alunos', `/alunos/${maria.studentId}`, '/codigos', '/relatorios', `/relatorios/alunos/${maria.studentId}`, '/notificacoes', '/perfil'];
  const studentRoutes = ['/treinos', `/meus-treinos/${workout.id}`, `/meus-treinos/${workout.id}/executar?dia=2`, '/historico', '/records', '/evolucao', '/meus-personals', '/notificacoes', '/perfil', '/codigo-personal'];
  const found = [];

  for (const [role, user, routes] of [['personal', personal, personalRoutes], ['aluno', maria, studentRoutes]]) {
    for (const viewport of [DESKTOP, MOBILE]) {
      await withPage(user, viewport, async (page, problems) => {
        for (const route of routes) {
          problems.length = 0;
          await open(page, route);
          await page.waitForTimeout(300);
          const state = await page.evaluate(() => ({
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            path: location.pathname + location.search,
          }));
          const issues = [...problems];
          if (state.overflowX) issues.push('rolagem horizontal');
          if (state.path !== route) issues.push(`redirecionou para ${state.path}`);
          if (issues.length) found.push(`${role} ${viewport.width}px ${route}: ${issues.join('; ')}`);
        }
      });
    }
  }

  assert.deepEqual(found, []);
});

test('menu "..." da lista de treinos abre por cima, inteiro e clicável (desktop e mobile)', async () => {
  const personal = await newPersonal();
  for (let i = 1; i <= 4; i += 1) await newWorkout(personal, `Treino ${i}`);

  for (const viewport of [DESKTOP, MOBILE]) {
    await withPage(personal, viewport, async (page) => {
      await open(page, '/dashboard');
      await page.waitForSelector('.wtable__row');
      const last = page.locator('.row-menu > button').last();
      await last.scrollIntoViewIfNeeded();
      await last.click();
      await page.waitForSelector('.row-menu__popover');

      const info = await page.evaluate(() => {
        const popover = document.querySelector('.row-menu__popover');
        const box = popover.getBoundingClientRect();
        const items = [...popover.querySelectorAll('[role=menuitem]')].map((el) => {
          const rect = el.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          return { text: el.textContent.trim(), clickable: popover.contains(hit) };
        });
        return { parent: popover.parentElement.tagName, inViewport: box.top >= 0 && box.bottom <= window.innerHeight && box.left >= 0 && box.right <= window.innerWidth, items };
      });

      assert.equal(info.parent, 'BODY', 'o menu sai da área de rolagem da tabela');
      assert.ok(info.inViewport, `menu cabe na tela (${viewport.width}px)`);
      assert.deepEqual(info.items.map((item) => item.text), ['Editar treino', 'Atribuir a alunos', 'Duplicar treino', 'Arquivar treino', 'Excluir treino']);
      assert.ok(info.items.every((item) => item.clickable), 'todos os itens clicáveis');

      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.row-menu__popover').count(), 0, 'Esc fecha o menu');
    });
  }
});

test('menu lateral do personal: o item da seção atual fica com o ícone verde e os outros ficam cinza', async () => {
  const personal = await newPersonal();
  // rota → [item do menu, ícone ativo (verde), ícone inativo (cinza)]
  const sections = [
    ['/alunos', 'Alunos', 'users-accent', 'users'],
    ['/dashboard', 'Treinos', 'dumbbell-nav', 'dumbbell-muted'],
    ['/relatorios', 'Relatórios', 'chart-accent', 'chart'],
    ['/codigos', 'Códigos', 'hash-accent', 'hash'],
    ['/perfil', 'Perfil', 'user-accent', 'user'],
  ];

  await withPage(personal, DESKTOP, async (page) => {
    for (const [route, current] of sections) {
      await open(page, route);
      for (const [, label, active, inactive] of sections) {
        const icon = await page.locator('.nav-item', { hasText: label }).locator('img').first().getAttribute('src');
        const expected = label === current ? active : inactive;
        assert.ok(icon.endsWith(`/${expected}.svg`), `em ${route}, o ícone de "${label}" deveria ser ${expected} (veio ${icon})`);
      }
    }
  });
});

test('editar treino: sem bloco "Informações" e copiar dia pergunta somar/substituir só quando o destino tem exercícios', async () => {
  const personal = await newPersonal();
  const workout = await newWorkout(personal, 'Base', [['Supino', 1], ['Crucifixo', 1], ['Agachamento', 2]]);

  for (const viewport of [DESKTOP, MOBILE]) {
    await withPage(personal, viewport, async (page) => {
      await open(page, `/treinos/${workout.id}`);
      await page.waitForSelector('.cal-day-head');
      assert.equal(await page.locator('h2', { hasText: 'Informações' }).count(), 0);
      assert.equal(await page.locator('button[form="workout-form"]').count(), 0);

      // Segunda → quinta (vazia): entra direto, sem pergunta
      await page.getByRole('button', { name: 'Copiar para...' }).click();
      await page.locator('.copy-day__chip', { hasText: 'quinta' }).click();
      await page.getByRole('button', { name: 'Copiar', exact: true }).click();
      await page.waitForSelector('.copy-day', { state: 'detached' });
      assert.equal((await countsByDay(personal, workout))[4], 2);

      // Segunda → terça (tem 1): pergunta; "Voltar" mantém a seleção; "Substituir" troca o conteúdo
      await page.getByRole('button', { name: 'Copiar para...' }).click();
      await page.locator('.copy-day__chip', { hasText: 'terça' }).click();
      await page.getByRole('button', { name: 'Copiar', exact: true }).click();
      await page.waitForSelector('.copy-day__question');
      assert.match(await page.locator('.copy-day__warn').textContent(), /histórico de execução/);
      await page.getByRole('button', { name: 'Voltar' }).click();
      assert.equal(await page.locator('.copy-day__chip[aria-pressed=true]').count(), 1, 'seleção mantida');
      await page.getByRole('button', { name: 'Copiar', exact: true }).click();
      await page.getByRole('button', { name: 'Substituir os exercícios' }).click();
      await page.waitForSelector('.copy-day', { state: 'detached' });
      assert.equal((await countsByDay(personal, workout))[2], 2, 'o Agachamento saiu e entraram os 2 da segunda');

      // De novo para terça, agora somando
      await page.getByRole('button', { name: 'Copiar para...' }).click();
      await page.locator('.copy-day__chip', { hasText: 'terça' }).click();
      await page.getByRole('button', { name: 'Copiar', exact: true }).click();
      await page.getByRole('button', { name: 'Somar aos exercícios' }).click();
      await page.waitForSelector('.copy-day', { state: 'detached' });
      assert.equal((await countsByDay(personal, workout))[2], 4);
    });

    // Volta o treino ao estado inicial para o próximo viewport
    const items = (await call('GET', `/workouts/${workout.id}/exercises`, personal.accessToken)).data;
    for (const item of items.filter((i) => i.day_index !== 1)) await call('DELETE', `/exercises/${item.id}`, personal.accessToken);
    await call('POST', `/workouts/${workout.id}/exercises`, personal.accessToken, { name: 'Agachamento', min_series: 3, min_reps: 10, day_index: 2 });
  }
});

test('atribuir e duplicar pelo painel: a coluna Alunos muda e o aluno só vê o que recebeu', async () => {
  const personal = await newPersonal();
  const maria = await newLinkedStudent(personal, 'Maria Souza');
  const joao = await newLinkedStudent(personal, 'João Lima');
  await newWorkout(personal, 'Treino Base', [['Supino reto', 1], ['Remada', 1]]);

  await withPage(personal, DESKTOP, async (page, problems) => {
    await open(page, '/dashboard');
    const row = () => page.locator('.wtable__row', { hasText: 'Treino Base' });
    assert.equal((await row().locator('> div').nth(3).textContent()).trim(), 'Sem alunos');

    // Atribuir à Maria
    await row().locator('.row-menu > button').click();
    await page.getByRole('menuitem', { name: 'Atribuir a alunos' }).click();
    await page.locator('.student-picker__row', { hasText: 'Maria Souza' }).click();
    await page.getByRole('button', { name: 'Salvar' }).click();
    await page.waitForSelector('.assign-modal', { state: 'detached' });
    await page.waitForFunction(() => document.body.innerText.includes('Maria Souza'));
    assert.equal((await row().locator('> div').nth(3).textContent()).trim(), 'Maria Souza');

    // Duplicar para o João: cai no editor da cópia com os exercícios e o João
    await row().locator('.row-menu > button').click();
    await page.getByRole('menuitem', { name: 'Duplicar treino' }).click();
    assert.equal(await page.locator('input[name="duplicate-name"]').inputValue(), 'Treino Base (cópia)');
    await page.locator('input[name="duplicate-name"]').fill('Treino do João');
    await page.locator('.student-picker__row', { hasText: 'João Lima' }).click();
    await page.getByRole('button', { name: 'Duplicar treino', exact: true }).click();
    await page.waitForURL(/\/treinos\/\d+$/);
    await page.waitForSelector('.assign-bar');
    assert.equal((await page.locator('.assign-bar__names').textContent()).trim(), 'João Lima');
    assert.equal(await page.locator('.ex-card').count(), 2);
    assert.deepEqual(problems, []);

    // Atribuir a ambos: aparece o aviso de que a mudança vale para todos
    await page.getByRole('button', { name: 'Atribuir a alunos' }).click();
    await page.locator('.student-picker__row', { hasText: 'Maria Souza' }).click();
    await page.getByRole('button', { name: 'Salvar' }).click();
    await page.waitForSelector('.assign-modal', { state: 'detached' });
    await page.waitForSelector('.assign-bar__warn');
    assert.match(await page.locator('.assign-bar__warn').textContent(), /valem para os 2 alunos/);
  });

  for (const [student, expected] of [[maria, ['Treino Base', 'Treino do João']], [joao, ['Treino do João']]]) {
    await withPage(student, DESKTOP, async (page) => {
      await open(page, '/treinos');
      await page.waitForTimeout(800);
      const text = await page.locator('body').innerText();
      for (const name of ['Treino Base', 'Treino do João']) {
        assert.equal(text.includes(name), expected.includes(name), `${student.user.name} ${expected.includes(name) ? 'vê' : 'não vê'} "${name}"`);
      }
    });
  }
});

test('aluno sem treino atribuído vê a mensagem de espera', async () => {
  const personal = await newPersonal();
  const lia = await newLinkedStudent(personal, 'Lia Nova');
  await newWorkout(personal, 'Treino de outro aluno');

  for (const viewport of [DESKTOP, MOBILE]) {
    await withPage(lia, viewport, async (page) => {
      await open(page, '/treinos');
      await page.waitForSelector('.empty-state');
      assert.match(await page.locator('.empty-state').first().textContent(), /Seu personal ainda não passou nenhum treino para você/);
    });
  }
});

test('aluno novo: o aviso do personal leva à página do aluno, onde se atribuem treinos', async () => {
  const personal = await newPersonal();
  const workout = await newWorkout(personal, 'Treino Inicial', [['Supino reto', 1]]);
  const bia = await newLinkedStudent(personal, 'Bia Chegou');

  await withPage(personal, DESKTOP, async (page, problems) => {
    await open(page, '/notificacoes');
    await page.locator('text=Novo aluno vinculado').first().click();
    await page.waitForURL(new RegExp(`/alunos/${bia.studentId}$`));
    await page.waitForSelector('#stu-workouts');
    assert.match(await page.locator('.empty-state', { hasText: 'Nenhum treino atribuído' }).textContent(), /Bia Chegou ainda não vê nenhum treino/);

    await page.getByRole('button', { name: 'Atribuir treinos' }).click();
    await page.locator('.student-picker__row', { hasText: 'Treino Inicial' }).click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.waitForSelector('.assign-modal', { state: 'detached' });
    await page.waitForSelector('.stu-workouts__item');
    assert.match(await page.locator('.stu-workouts__item').first().textContent(), /Treino Inicial/);
    assert.deepEqual(problems, []);
  });

  await withPage(bia, MOBILE, async (page) => {
    await open(page, '/treinos');
    await page.waitForTimeout(800);
    assert.ok((await page.locator('body').innerText()).includes('Treino Inicial'));
    await open(page, `/meus-treinos/${workout.id}`);
    assert.ok((await page.locator('body').innerText()).includes('Supino reto'));
  });
});

test('login pelo formulário leva cada perfil à sua tela inicial, rotas protegidas redirecionam e sair volta ao login', async () => {
  const personal = await newPersonal('Carlos Login');
  const student = await register('student', 'Maria Login');

  for (const [user, home, name] of [[personal, '/dashboard', 'personal'], [student, '/treinos', 'aluno']]) {
    const context = await browser.newContext({ viewport: DESKTOP });
    const page = await context.newPage();

    // Sem login, qualquer rota protegida manda para o login
    await open(page, home);
    assert.equal(new URL(page.url()).pathname, '/login', `${name} deslogado vai para o login`);

    await page.locator('input[name="email"]').fill(user.user.email);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.waitForURL(`**${home}`);

    await page.getByRole('button', { name: 'Sair' }).click();
    await page.waitForURL('**/login');
    assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), null, 'sair apaga a sessão');

    // Depois de sair, a rota protegida volta a mandar para o login
    await open(page, home);
    assert.equal(new URL(page.url()).pathname, '/login');
    await context.close();
  }

  // Cada perfil só abre as telas do seu papel
  await withPage(student, DESKTOP, async (page) => {
    await open(page, '/dashboard');
    assert.notEqual(new URL(page.url()).pathname, '/dashboard', 'aluno não abre o painel do personal');
  });
  await withPage(personal, DESKTOP, async (page) => {
    await open(page, '/treinos');
    assert.notEqual(new URL(page.url()).pathname, '/treinos', 'personal não abre a home do aluno');
  });
});

/** Elementos visíveis com fundo claro (fora o verde da marca): em tema escuro isso é sinal de estilo do navegador vazando. */
const findLightElements = () => {
  const found = [];
  const luminance = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (rect.width * rect.height < 150 || style.visibility === 'hidden' || style.display === 'none') continue;

    const match = style.backgroundColor.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (!match) continue;
    const [r, g, b] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const alpha = match[4] === undefined ? 1 : Number(match[4]);
    const isBrandGreen = g > r && g > b + 60 && r > 150;
    if (alpha >= 0.5 && luminance(r, g, b) >= 0.55 && !isBrandGreen) {
      found.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.innerText || '').trim().slice(0, 24)}" ${style.backgroundColor}`);
    }
  }

  return found;
};

test('nenhuma tela tem elemento claro demais (cadastro, login, campos e checkboxes) e o tema escuro vale para o navegador', async () => {
  const personal = await newPersonal();
  await newLinkedStudent(personal, 'Maria Souza');
  await newWorkout(personal, 'Treino A');
  const offenders = [];

  // Sem login: cadastro (escolha do tipo e formulário), login e recuperação de senha
  const anonymous = await browser.newContext({ viewport: DESKTOP });
  const anon = await anonymous.newPage();
  for (const route of ['/login', '/register', '/esqueci-senha']) {
    await open(anon, route);
    for (const item of await anon.evaluate(findLightElements)) offenders.push(`${route}: ${item}`);
  }
  await open(anon, '/register');
  const option = anon.locator('.register-option').first();
  assert.match(await option.getAttribute('class'), /button--outline/, 'a opção do cadastro mantém as classes do botão');
  await option.click();
  for (const item of await anon.evaluate(findLightElements)) offenders.push(`/register (formulário): ${item}`);

  // O preenchimento automático do Chrome (credenciais salvas) é tratado e o navegador sabe que o tema é escuro
  const theme = await anon.evaluate(() => {
    let autofillRules = 0;
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // folha de outro domínio (fontes): o navegador não deixa ler
      }
      for (const rule of rules) if (rule.cssText.includes(':-webkit-autofill')) autofillRules += 1;
    }
    return { autofillRules, colorScheme: getComputedStyle(document.documentElement).colorScheme };
  });
  assert.ok(theme.autofillRules >= 2, 'regras de preenchimento automático carregadas');
  assert.equal(theme.colorScheme, 'dark');
  await anonymous.close();

  // Logado: telas com campos, modais e caixas de seleção
  await withPage(personal, DESKTOP, async (page) => {
    for (const route of ['/dashboard', '/treinos/novo', '/alunos']) {
      await open(page, route);
      for (const item of await page.evaluate(findLightElements)) offenders.push(`${route}: ${item}`);
    }

    await open(page, '/dashboard');
    await page.locator('.row-menu > button').first().click();
    await page.getByRole('menuitem', { name: 'Atribuir a alunos' }).click();
    await page.waitForSelector('.student-picker__row');
    for (const item of await page.evaluate(findLightElements)) offenders.push(`modal de atribuir: ${item}`);
  });

  assert.deepEqual(offenders, []);
});

// ---------- execução ----------
(async () => {
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  let failed = 0;

  const filter = (process.env.E2E_FILTER || '').toLowerCase();

  for (const { name, fn } of tests.filter((item) => item.name.toLowerCase().includes(filter))) {
    const started = Date.now();
    try {
      await fn();
      console.log(`  ✔ ${name} (${Math.round((Date.now() - started) / 100) / 10}s)`);
    } catch (error) {
      failed += 1;
      console.log(`  ✖ ${name}\n      ${String(error.message).split('\n').join('\n      ')}`);
    }
  }

  await browser.close();
  const ran = tests.filter((item) => item.name.toLowerCase().includes(filter)).length;
  console.log(`\n${ran - failed}/${ran} testes de tela passaram`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('Falha ao iniciar os testes de tela:', error.message);
  process.exit(1);
});
