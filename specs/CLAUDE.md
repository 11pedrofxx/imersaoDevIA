# CLAUDE.md — Academia Training

Guia para quem (pessoa ou agente) for codar neste projeto. Prefira o código e as specs como fonte de verdade; este arquivo só registra convenções e armadilhas.

**Idioma:** o projeto e o usuário usam português (Brasil). Textos de interface, mensagens de erro, commits e documentação em português.

## 1. Visão geral

- **Backend:** Node 20, Express, MySQL 8 com SQL puro (`mysql2`), validação com Joi, JWT (access 1h, refresh 7d).
- **Frontend:** React 18, Vite, react-router-dom 7, Axios, react-hot-toast. CSS em arquivos, sem biblioteca de componentes.
- **Banco:** `database/schema.sql` (instalação do zero) e `database/migrations/NNN_*.sql` (mudanças em bancos que já existem).
- **Especificação:** `specs/useCases.md` (casos de uso, UC001 a UC021), `specs/ui-ux.md`, `specs/data-modeling.md`, `specs/architecture.md`, e o plano em `specs/roadmap.md`.

Os dois perfis são **personal** (cria treinos, atribui a alunos) e **aluno** (executa os treinos que recebeu).

## 2. Estrutura

```
backend/
  server.js                 entrada (carrega .env e inicia o agendador)
  src/app.js                monta as rotas em /api
  src/routes/               só mapeia URL → controller, com middlewares de papel
  src/controllers/          lê req, valida (validators/), chama service, responde
  src/services/             regras de negócio; `workoutAccess.js` é a regra de acesso do aluno
  src/models/               SQL (uma classe por tabela ou agregado)
  src/validators/           schemas Joi; `validate.js` tem `validate()` e `parseId()`
  src/middleware/           verifyToken, requirePersonal, requireStudent, rateLimiter, errorHandler
  src/utils/                erros (AppError e subclasses), calendário, progressão, CSV
  tests/unit/               node:test, sem banco
  tests/integration/        node:test contra o banco real; `tests/helpers.js` sobe o servidor
frontend/
  src/pages/                telas (uma por rota, registradas em App.jsx)
  src/components/           componentes reutilizáveis (modais, tabela, calendário)
  src/services/             uma classe com métodos estáticos por recurso (usa `request()`)
  src/hooks/                estado de telas (useWorkout, useWorkouts, ...)
  src/styles/               app.css (tokens e base), responsive.css (importado por último), um CSS por tela/recurso
e2e/                        testes de tela em Chrome real (playwright-core)
deploy/                     smoke.js (checagem da API), Caddyfile, backup.sh
```

Fluxo de uma requisição: `route → controller → service → model`. Não faça SQL fora de `models/` nem regra de negócio em controller.

## 3. Comandos

| O que | Comando | Onde |
|---|---|---|
| Testes do backend (unitários + integração) | `npm test` | `backend/` |
| Só integração / só unitários | `npm run test:integration` / `npm run test:unit` | `backend/` |
| Lint do backend | `npm run lint` (19 avisos antigos, 0 erros é o esperado) | `backend/` |
| Lint do frontend | `npm run lint` (1 aviso antigo em `authService.js`) | `frontend/` |
| Build do frontend | `npx vite build` | `frontend/` |
| Smoke da API no ar | `node deploy/smoke.js http://localhost:5000` | raiz |
| Testes de tela | `E2E_BASE_URL=... E2E_API_URL=... npm test` (ver `e2e/README.md`) | `e2e/` |
| Filtrar testes de tela | `E2E_FILTER="parte do nome" npm test` | `e2e/` |

Ao terminar uma mudança, rode no mínimo: testes do backend, lint dos dois lados e build do frontend. Se mexeu em tela, rode também as telas (e2e).

## 4. Ambiente local

- **Banco:** `docker compose up -d db` (porta 3306, banco `academia_training`, usuário `app_user`). As senhas estão em `docker-compose.yml` e `backend/.env.example`; o `.env` real não vai para o git.
- **API:** `backend/.env` a partir de `.env.example`. Padrão `PORT=5000`.
- **Frontend:** Vite na porta 3000 com `VITE_API_URL=http://localhost:5000/api`. Sem essa variável o frontend aponta para `localhost:5000`.
- **Testes de integração precisam de `DATABASE_*` no ambiente.** Sem banco configurado, eles não passam nem falham: saem como `pass 0 fail 0`. Olhe o número de testes antes de confiar num verde.
- **Limites de requisição** (`rateLimiter.js`) ficam ligados só em produção, ou com variável de ambiente como `IMPORT_RATE_LIMIT_MAX`. Testes em série podem bater neles se o ambiente for produção.
- **Processos:** suba só o que precisa e encerre só o que você iniciou (guarde o PID). Não mexa em containers ou portas de outros projetos.

## 5. Banco de dados

- **Mudança de schema:** crie `database/migrations/NNN_descricao.sql` com o próximo número **e** atualize `database/schema.sql` com o estado final, incluindo o nome do arquivo no `INSERT INTO schema_migrations` do fim. Os dois precisam bater.
- **Aplicar:** `npm run migrate` em `backend/` (`-- status` e `-- baseline N` também; ver `deploy/README.md`). Banco sem registro exige `baseline`: não rode a 006 duas vezes. O teste que compara migrações com o schema (`tests/integration/migrator.test.js`) só roda com `TEST_DB_ADMIN_PASSWORD` definido (a senha de root do MySQL de teste); sem ela aparece como pulado. Ao criar uma migração, rode-o.
- **Teste o `schema.sql` num banco novo, nunca no banco de trabalho.** Ele não tem `USE` nem `CREATE DATABASE`: cria as tabelas no banco informado (`mysql ... nome_do_banco < database/schema.sql`). Não os recoloque: o `DB_NAME` de produção deixaria de funcionar.
- **Chaves estrangeiras com `ON DELETE CASCADE`:** apagar um exercício apaga `exercise_records` e `exercise_best_records`; apagar um treino apaga exercícios e atribuições. Pense no histórico antes de apagar.
- **`exercises.order` não tem índice único.** A unicidade de posição é checada na aplicação (`Exercise.orderTaken`).
- **Datas:** a sessão do MySQL está em UTC e o Node está em UTC−3. Contas de dias (dias sem treinar, dia da semana) devem ser feitas **no SQL** (`TIMESTAMPDIFF`, `CURDATE`), não no JavaScript.
- **Transações:** operações que mexem em várias linhas (cópia de dia, duplicação, atribuição) usam `beginTransaction`/`commit`/`rollback` com uma conexão do pool.

## 6. Convenções da API

- Sucesso: `{ message, data }`. Erro: `{ error, status }`. Em desenvolvimento o erro também traz `stack`.
- Erros: lance `AppError` ou uma das subclasses de `utils/errors.js` (`ValidationError` 400, `AuthenticationError` 401, `AuthorizationError` 403, `NotFoundError` 404, `ConflictError` 409, `TooManyRequestsError` 429). Erro desconhecido vira 500 genérico.
- **Papel errado responde 401**, por convenção mantida desde o início (não 403). Não mude sem combinar.
- **Recurso de outro usuário responde 404**, para não revelar que ele existe. Vale para personal e para aluno.
- Validação de entrada sempre com Joi em `validators/`, com `stripUnknown`. Mensagens de erro em português.
- Rotas do personal usam `requirePersonal`; rotas do aluno, `requireStudent`. Rota aberta a ambos usa `requireRole(['personal','student'])`.

**Regra de acesso do aluno a treino:** o treino precisa estar ativo, o aluno vinculado ao personal dono **e** atribuído a ele (`services/workoutAccess.js`). Use essa função em qualquer rota nova que o aluno acesse. Não faça a checagem na mão.

## 7. Convenções do frontend

- Chamadas à API passam por `services/*.js` (métodos estáticos, `request()` devolve `response.data.data`). Telas não usam `api` direto.
- Feedback com `toast` (react-hot-toast). **Nunca** `window.alert` nem `window.confirm`.
- Confirmação de ação destrutiva: `ConfirmDialog`. Formulário em modal: `FormModal`.
- Estilo: use os tokens de `styles/app.css` (`--color-primary`, `--color-background-*`, `--color-border`, `--radius-*`, `--font-family`). Não coloque cor fixa em componente.
- Mobile: cada tela precisa funcionar em 390 px. Breakpoints ficam em `responsive.css`.
- Popover de linha de tabela (`RowMenu`) é renderizado no `body`: a tabela tem `overflow` e cortaria o menu.
- Ícones: arquivos em `frontend/public/icons/` com `<Icon name="...">`. Ícone de menu ativo usa o sufixo `-accent` (ou o nome `*-nav`) e o inativo tem cor cinza.

## 8. Figma e UX (regra de ouro)

- Arquivo do Figma: `R8pdk6BolGnxQlTGsiUZUk`, página "App – Telas" (frames de Acesso, Aluno, Personal e Web).
- **Tela com frame:** siga o frame fielmente. Não invente seção, campo, botão ou aba.
- **Tela sem frame** (ex.: relatórios, gestão de alunos, progressão, perfil do personal, copiar dia, atribuir treino, duplicar): implemente como **proposta de UX/UI**, registre isso no caso de uso correspondente em `specs/useCases.md` e avise que depende de aprovação.
- Quando o caso de uso e o Figma divergirem, registre a divergência e decida antes de codificar.

## 9. Git e publicação

- A única branch remota é **`master`**. Quando o usuário disser "main", ele quer dizer `master`.
- **Só faça commit e publique quando o usuário pedir.** Fluxo usado até aqui:
  1. Crie uma branch `feature/<assunto>` a partir da `master`.
  2. Faça o commit na branch.
  3. Avance a `master` com `git merge --ff-only feature/<assunto>`.
  4. `git push origin master` e `git push -u origin feature/<assunto>`.
- **Lockfiles são versionados:** `backend/package-lock.json`, `frontend/package-lock.json` e `e2e/package-lock.json` entram no commit junto com qualquer mudança de dependência. Sem eles, `npm install` no CI e nos Dockerfiles resolve versões diferentes das testadas. Ao mudar dependências, rode `npm install` e commite o lockfile alterado.
- Mensagens de commit em português, no formato `feat:`, `fix:` ou `chore:`, com resumo em tópicos quando a mudança for grande. Termine com o trailer `Co-Authored-By` indicado pelo sistema naquela sessão.
- Conferir o CI depois do push: o workflow `.github/workflows/ci.yml` tem os jobs backend (lint), frontend (lint e build), smoke, e2e (testes de tela) e docker.

## 10. Testes: como escrever

- Use `node:test` e `assert/strict`. Cada arquivo de integração sobe o servidor com `startServer()` no `before` e chama `stopServer()` no `after`.
- Os helpers criam usuários com e-mails únicos e senha `password123`. Use `registerPersonal`, `registerStudent`, `link` e `createWorkout`.
- **Atribuição:** `link()` e `createWorkout()` atribuem o treino aos alunos vinculados por padrão. Para testar atribuição de verdade, passe `{ assign: false }` e use `assign(personal, workout, [student])`.
- `api(method, path, { token, body })` devolve `{ status, body, data }`: `data` é o campo `data` da resposta, e `body` é o JSON completo (use `body.error` ou `body.message` para mensagens).
- Recue datas no banco com `UPDATE ... DATE_SUB(NOW(), INTERVAL n DAY)` quando o teste precisar de "passado".

## 11. Armadilhas conhecidas

- Carregar `schema.sql` à mão exige informar o banco de destino; confira o nome antes de rodar.
- `scratchpad/` (a pasta temporária da sessão) é apagada em limpezas. Nada que precise ser mantido deve ficar só lá.
- Testes de tela criam dados reais no banco que estiver apontado. Use um banco de teste.
- `order` é palavra reservada no MySQL: escreva sempre entre crases.
- Strings de DECIMAL chegam como texto do MySQL: normalize antes de devolver para a API (`normalize` em `Exercise.js`).
- Cardio não aceita séries nem repetições, e musculação não aceita campos de cardio (validado no backend).

## 12. Decisões em aberto

Quando resolver um destes, atualize este trecho e a spec correspondente:

- Nome, descrição e período do treino não podem mais ser editados em "Editar treino" (o bloco foi retirado a pedido). Proposta: modal em "Editar treino" (ver UC008).
- Aluno que já começou um treino pode terminá-lo mesmo depois de a atribuição ser retirada; um treino novo é recusado (ver UC021).
- Aprovação das telas sem frame no Figma (relatórios, gestão de alunos, progressão, perfil do personal, copiar dia, atribuir e duplicar).
- Logout não invalida o token; token fica no `localStorage`; senha exige só 8 caracteres.
- Envio real de e-mail (SMTP) ainda não configurado.
- Deploy em produção adiado pelo usuário, até o projeto estar completo.
- Roadmap 2.5 (fotos e mídia) ainda não iniciado.
