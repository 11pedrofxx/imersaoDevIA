# RoadMap - Academia Training App

**Data de Inicio:** 2026-12-18  
**Objetivo:** Ir de Zero para MVP em Produção

---

## 📊 Visão Geral do RoadMap

```
┌──────────────────────────────────────────────────────────────────┐
│                      ACADEMIA TRAINING APP                       │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  FASE 0 (1 semana)       FASE 1 (MVP)       FASE 2 (Valor)     │
│  ─────────────────       ──────────────     ──────────────      │
│  Infra & Setup           Core Features      Enhancements       │
│  Git, Docker,            Auth               Notificações       │
│  Eslint, etc             Treinos            Analytics          │
│                          Records            Mobile              │
│                          ~6 semanas         ~4 semanas         │
│                          Deploy com Docker                      │
│                          Go Live!                               │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 🎯 FASE 0: Setup Inicial (1 semana)

### Objetivos
- ✅ Preparar ambiente de desenvolvimento
- ✅ Setup de repositório Git
- ✅ Estrutura base de pastas
- ✅ Configurações de ferramentas
- ✅ Docker compose local

### Tasks

#### 0.1 Setup Git e Repositório
- [ ] Criar repositório Git (GitHub/GitLab)
- [ ] Estrutura inicial de branches (`main`, `develop`, `feature/*`)
- [ ] Adicionar `.gitignore` (node_modules, .env, dist)
- [ ] Adicionar `README.md` com instruções
- [ ] Configurar GitHub Actions (CI/CD básico - opcional para MVP)
- [ ] **Duração:** 2-3 horas

#### 0.2 Backend - Setup Node/Express
- [ ] Criar pasta `backend/`
- [ ] `npm init` e instalar dependências principais
  - express, mysql2, bcryptjs, jsonwebtoken, dotenv, cors, helmet, joi
- [ ] Criar estrutura de pastas (routes, controllers, services, models, etc)
- [ ] Configurar `server.js` básico
- [ ] Configurar variáveis de ambiente (`.env.example`)
- [ ] Criar `Dockerfile` e `.dockerignore`
- [ ] **Duração:** 3-4 horas

#### 0.3 Frontend - Setup React/Vite
- [ ] Criar pasta `frontend/`
- [ ] `npm create vite@latest` com React
- [ ] Instalar dependências principais
  - react-router, axios, context API
- [ ] Criar estrutura de pastas (pages, components, hooks, services, etc)
- [ ] Configurar `vite.config.js`
- [ ] Criar `Dockerfile` e `.dockerignore`
- [ ] **Duração:** 2-3 horas

#### 0.4 Database - MySQL Setup
- [ ] Criar `database/schema.sql` com todas as tabelas (usar script de data-modeling.md)
- [ ] Criar `docker-compose.yml` local (MySQL, Backend, Frontend)
- [ ] Testar conexão local
- [ ] **Duração:** 1-2 horas

#### 0.5 Configurações Gerais
- [ ] Eslint + Prettier (Backend + Frontend)
- [ ] Adicionar scripts `package.json` (dev, build, start, test)
- [ ] Criar `docker-compose.yml` desenvolvimento
- [ ] Criar documentação de setup local
- [ ] **Duração:** 1-2 horas

#### 0.6 Testing Infrastructure (Opcional para MVP)
- [ ] Setup Jest (backend)
- [ ] Setup Vitest + React Testing Library (frontend)
- [ ] Exemplo de teste
- [ ] **Duração:** 1 hora
- **Prioridade:** ⭐ Baixa (pode pular para MVP v1.1)

### Critério de Conclusão
- ✅ Conseguir fazer `docker-compose up` e ter tudo rodando
- ✅ Conseguir fazer requisição GET simples: `localhost:5000/api/health`
- ✅ Conseguir acessar frontend: `localhost:3000`
- ✅ Conseguir conectar ao MySQL via backend

### Tempo Total Estimado: **1 semana** (40 horas)

---

## 🚀 FASE 1: MVP (Mínimo Viável) - 6 semanas

### Objetivos
- ✅ Autenticação completa (register, login, JWT)
- ✅ Fluxo Personal: Criar e editar treinos
- ✅ Fluxo Aluno: Vincular, ver treinos, executar
- ✅ Sistema de Records pessoais
- ✅ Deploy em produção com Docker
- ✅ App pronta para usar

### 1.1 Autenticação Backend (1 semana)

#### 1.1.1 Modelos de Dados
- [ ] `User` model (create, findByEmail, findById)
- [ ] `Personal` model (create, findByUserId)
- [ ] `Student` model (create, findByUserId)
- [ ] **Duração:** 4-6 horas

#### 1.1.2 Serviços de Autenticação
- [ ] `authService.registerPersonal()` - Criar personal + user + gerar código
- [ ] `authService.registerStudent()` - Criar aluno + user
- [ ] `authService.login()` - Validar credenciais, gerar JWT
- [ ] `authService.refreshToken()` - Renovar access token
- [ ] `authService.forgotPassword()` - Enviar link (simulado)
- [ ] `authService.resetPassword()` - Resetar senha
- [ ] **Duração:** 8-10 horas

#### 1.1.3 Controllers e Routes
- [ ] `POST /api/auth/register/personal` - Registrar personal
- [ ] `POST /api/auth/register/student` - Registrar aluno
- [ ] `POST /api/auth/login` - Login
- [ ] `POST /api/auth/refresh` - Refresh token
- [ ] `POST /api/auth/logout` - Logout
- [ ] `POST /api/auth/forgot-password` - Solicitar reset
- [ ] `POST /api/auth/reset-password` - Reset senha
- [ ] Validação com Joi
- [ ] Error handling
- [ ] **Duração:** 6-8 horas

#### 1.1.4 Middleware de Autenticação
- [ ] `authMiddleware.verifyToken()` - Verificar JWT
- [ ] `roleMiddleware.requireRole()` - Verificar role (personal/student)
- [ ] Error handler middleware
- [ ] **Duração:** 2-3 horas

### Critério de Conclusão (1.1)
- ✅ Conseguir registrar personal e receber código
- ✅ Conseguir registrar aluno
- ✅ Conseguir fazer login e receber token JWT
- ✅ Conseguir usar token em requisição protegida
- ✅ Conseguir fazer refresh de token
- ✅ Testes manuais com Postman/Insomnia

---

### 1.2 Autenticação Frontend (1 semana)

#### 1.2.1 Componentes e Pages
- [ ] `LoginPage.jsx` - Formulário de login
- [ ] `RegisterPersonalPage.jsx` - Registro personal
- [ ] `RegisterStudentPage.jsx` - Registro aluno (fase 1)
- [ ] `RegisterStudentCodePage.jsx` - Vinculação código (fase 2)
- [ ] `ForgotPasswordPage.jsx` - Recuperar senha
- [ ] `ProfilePage.jsx` - Perfil do usuário
- [ ] **Duração:** 8-10 horas

#### 1.2.2 Hooks e Context
- [ ] `useAuth()` hook - Gerenciar autenticação
- [ ] `AuthContext.jsx` - Context global de auth
- [ ] `PrivateRoute.jsx` - Proteger rotas
- [ ] `useForm()` hook - Gerenciar formulários
- [ ] **Duração:** 4-6 horas

#### 1.2.3 Serviços e API
- [ ] `api.js` - Configuração Axios com interceptadores
- [ ] `authService.js` - Chamadas de auth
- [ ] Armazenar/recuperar token do localStorage
- [ ] **Duração:** 2-3 horas

#### 1.2.4 Validação e Formulários
- [ ] Validação client-side com Zod ou Yup
- [ ] Componentes de Input reutilizáveis
- [ ] Feedback de erros
- [ ] Loading states
- [ ] **Duração:** 4-5 horas

### Critério de Conclusão (1.2)
- ✅ Conseguir registrar (personal e aluno)
- ✅ Conseguir fazer login
- ✅ Token armazenado em localStorage
- ✅ Conseguir fazer logout
- ✅ Redirecionamentos corretos (autenticado vs não-autenticado)
- ✅ Testes manuais no browser

---

### 1.3 Backend - Treinos (1.5 semanas)

#### 1.3.1 Modelos
- [ ] `Workout` model (create, update, delete, findById, findByPersonal)
- [ ] `Exercise` model (create, update, delete, findByWorkout)
- [ ] **Duração:** 3-4 horas

#### 1.3.2 Serviços
- [ ] `workoutService.createWorkout()` - Criar treino
- [ ] `workoutService.updateWorkout()` - Editar treino
- [ ] `workoutService.deleteWorkout()` - Deletar treino
- [ ] `workoutService.getWorkouts()` - Listar treinos do personal
- [ ] `workoutService.getWorkoutDetails()` - Detalhes com exercícios
- [ ] `workoutService.changeStatus()` - Ativo/Inativo/Arquivado
- [ ] `exerciseService.addExercise()` - Adicionar exercício
- [ ] `exerciseService.updateExercise()` - Editar exercício
- [ ] `exerciseService.deleteExercise()` - Deletar exercício
- [ ] **Duração:** 10-12 horas

#### 1.3.3 Controllers e Routes
- [ ] `POST /api/workouts` - Criar treino
- [ ] `GET /api/workouts` - Listar meus treinos
- [ ] `GET /api/workouts/:id` - Detalhes
- [ ] `PUT /api/workouts/:id` - Editar
- [ ] `DELETE /api/workouts/:id` - Deletar
- [ ] `PATCH /api/workouts/:id/status` - Mudar status
- [ ] `POST /api/workouts/:workoutId/exercises` - Adicionar exercício
- [ ] `PUT /api/exercises/:id` - Editar exercício
- [ ] `DELETE /api/exercises/:id` - Deletar exercício
- [ ] Validações
- [ ] **Duração:** 8-10 horas

### Critério de Conclusão (1.3)
- ✅ Conseguir criar treino com exercícios via API
- ✅ Conseguir editar treino
- ✅ Conseguir deletar exercício
- ✅ Listar treinos do personal
- ✅ Testes com Postman

---

### 1.4 Frontend - Treinos (Personal) (1 semana)

#### 1.4.1 Pages
- [ ] `DashboardPage.jsx` - Listar meus treinos
- [ ] `CreateWorkoutPage.jsx` - Criar novo treino
- [ ] `EditWorkoutPage.jsx` - Editar treino
- [ ] **Duração:** 10-12 horas

#### 1.4.2 Componentes
- [ ] `WorkoutCard.jsx` - Card do treino
- [ ] `WorkoutForm.jsx` - Formulário (create/edit)
- [ ] `ExerciseForm.jsx` - Adicionar/editar exercício
- [ ] `ExerciseList.jsx` - Lista de exercícios
- [ ] `Button.jsx`, `Card.jsx`, `Input.jsx` - Componentes base
- [ ] **Duração:** 8-10 horas

#### 1.4.3 Hooks e Services
- [ ] `useWorkout()` hook - Gerenciar treinos
- [ ] `workoutService.js` - Chamadas à API
- [ ] **Duração:** 2-3 horas

### Critério de Conclusão (1.4)
- ✅ Conseguir criar treino com exercícios no frontend
- ✅ Conseguir editar treino
- ✅ Conseguir deletar exercício
- ✅ UI responsiva conforme design do Figma
- ✅ Testes manuais completos

---

### 1.5 Backend - Vinculação (1 semana)

#### 1.5.1 Modelos
- [ ] `PersonalStudent` model (create, delete, findByPersonal, findByStudent)
- [ ] **Duração:** 2-3 horas

#### 1.5.2 Serviços
- [ ] `codeService.generateCode()` - Gerar código único
- [ ] `personalService.linkStudent()` - Vincular aluno via código
- [ ] `personalService.unlinkStudent()` - Desagregar aluno
- [ ] `personalService.generateNewCode()` - Novo código (mantém antigos vinculados)
- [ ] `personalService.getMyStudents()` - Listar alunos do personal
- [ ] `personalService.removeStudent()` - Remover aluno
- [ ] `studentService.getMyPersonals()` - Listar personals do aluno
- [ ] **Duração:** 8-10 horas

#### 1.5.3 Controllers e Routes
- [ ] `POST /api/personals/link-student` - Vincular aluno
- [ ] `POST /api/personals/unlink-student/:personalId` - Desagregar
- [ ] `POST /api/personals/generate-code` - Novo código
- [ ] `GET /api/personals/my-code` - Ver meu código
- [ ] `GET /api/personals/my-students` - Listar alunos
- [ ] `DELETE /api/personals/remove-student/:studentId` - Remover aluno
- [ ] Validações
- [ ] **Duração:** 6-8 horas

### Critério de Conclusão (1.5)
- ✅ Personal consegue ver seu código
- ✅ Personal consegue gerar novo código
- ✅ Aluno consegue vincular com código
- ✅ Aluno consegue desagregar
- ✅ Personal consegue ver lista de alunos
- ✅ Personal consegue remover aluno

---

### 1.6 Frontend - Vinculação (Aluno) (5 dias)

#### 1.6.1 Pages e Componentes
- [ ] `RegisterStudentCodePage.jsx` - Tela de código após registrar
- [ ] `LinkPersonalModal.jsx` - Modal para vincular
- [ ] `MyPersonalsPage.jsx` - Listar meus personals
- [ ] **Duração:** 6-8 horas

#### 1.6.2 Serviços
- [ ] `personalService.js` - Chamadas à API
- [ ] **Duração:** 1-2 horas

### Critério de Conclusão (1.6)
- ✅ Aluno consegue inserir código após registrar
- ✅ Aluno consegue vincular-se
- ✅ Aluno consegue ver personals vinculados
- ✅ Aluno consegue desagregar

---

### 1.7 Backend - Treinos para Alunos (5 dias)

#### 1.7.1 Serviços
- [ ] `studentService.getMyPersonalWorkouts()` - Listar treinos do personal
- [ ] `studentService.getWorkoutDetails()` - Ver detalhes do treino
- [ ] **Duração:** 2-3 horas

#### 1.7.2 Routes
- [ ] `GET /api/workouts/personal/:personalId` - Treinos do personal
- [ ] `GET /api/workouts/:id` - Detalhes (aluno pode acessar)
- [ ] **Duração:** 1-2 horas

### Critério de Conclusão (1.7)
- ✅ Aluno consegue ver treinos do personal vinculado
- ✅ Aluno consegue ver detalhes do treino

---

### 1.8 Frontend - Dashboard Aluno (5 dias)

#### 1.8.1 Pages
- [ ] `DashboardPage.jsx` - Ver treinos
- [ ] `WorkoutDetailsPage.jsx` - Detalhes do treino
- [ ] **Duração:** 4-5 horas

#### 1.8.2 Componentes
- [ ] `WorkoutCard.jsx` - Card para aluno (simplificado)
- [ ] `ExerciseList.jsx` - Listar exercícios
- [ ] **Duração:** 2-3 horas

### Critério de Conclusão (1.8)
- ✅ Aluno consegue ver treinos
- ✅ Aluno consegue ver detalhes do treino
- ✅ UI responsiva

---

### 1.9 Backend - Execução de Treino (1 semana)

#### 1.9.1 Modelos
- [ ] `WorkoutExecution` model (create, findById, findByStudent)
- [ ] `ExerciseRecord` model (create, findByExecution)
- [ ] `ExerciseBestRecord` model (create/update, findByStudent)
- [ ] **Duração:** 4-5 horas

#### 1.9.2 Serviços
- [ ] `executionService.startExecution()` - Iniciar execução
- [ ] `executionService.recordExercise()` - Registrar exercício
- [ ] `executionService.finishExecution()` - Finalizar execução
- [ ] `recordService.updateBestRecord()` - Atualizar record pessoal (trigger ou código)
- [ ] `recordService.getMyRecords()` - Listar meus records
- [ ] `recordService.getRecordDetails()` - Detalhes do record
- [ ] `recordService.getExecutionHistory()` - Histórico de execuções
- [ ] **Duração:** 12-15 horas

#### 1.9.3 Controllers e Routes
- [ ] `POST /api/workouts/:id/execute` - Iniciar
- [ ] `POST /api/executions/:executionId/record` - Registrar exercício
- [ ] `POST /api/executions/:executionId/finish` - Finalizar
- [ ] `GET /api/records` - Meus records
- [ ] `GET /api/records/:exerciseId` - Detalhes record
- [ ] `GET /api/executions/history` - Histórico
- [ ] Validações
- [ ] **Duração:** 8-10 horas

### Critério de Conclusão (1.9)
- ✅ Conseguir iniciar execução
- ✅ Conseguir registrar exercício
- ✅ Conseguir finalizar execução
- ✅ Record pessoal ser atualizado automaticamente
- ✅ Conseguir ver records
- ✅ Conseguir ver histórico

---

### 1.10 Frontend - Executar Treino (1 semana)

#### 1.10.1 Pages
- [ ] `ExecuteWorkoutPage.jsx` - Tela de execução
- [ ] `WorkoutSummaryPage.jsx` - Resumo após conclusão
- [ ] `MyRecordsPage.jsx` - Meus records
- [ ] `RecordDetailsPage.jsx` - Detalhes do record
- [ ] `HistoryPage.jsx` - Histórico de execuções
- [ ] **Duração:** 12-15 horas

#### 1.10.2 Componentes
- [ ] `ExerciseExecutionForm.jsx` - Formulário durante treino
- [ ] `RecordCard.jsx` - Card de record
- [ ] `HistoryList.jsx` - Lista de histórico
- [ ] **Duração:** 4-6 horas

#### 1.10.3 Hooks e Services
- [ ] `useExecution()` hook
- [ ] `executionService.js`
- [ ] **Duração:** 2-3 horas

### Critério de Conclusão (1.10)
- ✅ Conseguir executar treino completo
- ✅ Conseguir registrar cada exercício
- ✅ Ver resumo após conclusão
- ✅ Ver records atualizados
- ✅ Ver histórico de execuções
- ✅ UI conforme design

---

### 1.11 Perfil e Configurações (3 dias)

#### Backend
- [ ] `GET /api/users/profile` - Meu perfil
- [ ] `PUT /api/users/profile` - Atualizar perfil
- [ ] `POST /api/users/change-password` - Mudar senha
- [ ] **Duração:** 4-5 horas

#### Frontend
- [ ] `ProfilePage.jsx` - Página de perfil
- [ ] `EditProfileModal.jsx` - Editar perfil
- [ ] **Duração:** 3-4 horas

### Critério de Conclusão (1.11)
- ✅ Conseguir ver perfil
- ✅ Conseguir editar nome, dados físicos
- ✅ Conseguir mudar senha

---

### 1.12 Deploy em Produção (5 dias)

#### 1.12.1 Docker & Environment
- [ ] Criar `Dockerfile.prod` para backend
- [ ] Criar `Dockerfile.prod` para frontend (nginx)
- [ ] Criar `docker-compose.prod.yml`
- [ ] Configurar variáveis de ambiente
- [ ] **Duração:** 4-5 horas

#### 1.12.2 Servidor & Hosting
- [ ] Escolher plataforma (DigitalOcean, AWS, Heroku, etc)
- [ ] Configurar servidor
- [ ] Configurar domain + SSL
- [ ] **Duração:** 4-6 horas

#### 1.12.3 CI/CD Básico
- [ ] GitHub Actions com testes
- [ ] Deploy automático
- [ ] **Duração:** 4-5 horas
- **Prioridade:** ⭐ Média (manual é ok para MVP v1.0)

#### 1.12.4 Testes de Produção
- [ ] Testar todos os fluxos em produção
- [ ] Verificar performance
- [ ] Verificar segurança (HTTPS, headers)
- [ ] **Duração:** 2-3 horas

### Critério de Conclusão (1.12)
- ✅ App rodando em produção
- ✅ Conseguir registrar via app live
- ✅ Conseguir fazer login
- ✅ Conseguir criar treino
- ✅ Conseguir vincular aluno
- ✅ Conseguir executar treino
- ✅ HTTPS funcionando
- ✅ Database backup automático

---

### 1.13 Testes e QA (Integração) (3 dias)

#### QA Manual
- [ ] Testar todos os fluxos de ponta a ponta
- [ ] Testar responsividade (mobile, tablet, desktop)
- [ ] Testar performance
- [ ] Testar segurança (SQL injection, XSS, CSRF)
- [ ] Bug fixes
- [ ] **Duração:** 8-10 horas

#### Testes Automáticos (Opcional)
- [ ] Testes unitários (backend services)
- [ ] Testes de integração (API endpoints)
- [ ] **Duração:** 4-6 horas
- **Prioridade:** ⭐ Baixa (manual é ok para MVP)

### Critério de Conclusão (1.13)
- ✅ Zero bugs conhecidos críticos
- ✅ Todos os fluxos funcionando
- ✅ Performance aceitável (< 2s page load)
- ✅ Responsivo em mobile

---

### FASE 1 - Tempo Total Estimado: **6 semanas** (240 horas)

#### Breakdown por Área:
- **Backend:** ~90 horas (Auth, Treinos, Execução)
- **Frontend:** ~90 horas (Auth, UI, Interação)
- **DevOps/Deploy:** ~20 horas (Docker, Servidor)
- **QA/Testes:** ~20 horas (Manual, bugs)
- **Buffer/Issues:** ~20 horas (imprevistos)

#### Timeline Sugerido:
```
Semana 1: Fase 0 (Setup)
Semana 2: 1.1 + 1.2 (Auth)
Semana 3: 1.3 + 1.4 (Treinos)
Semana 4: 1.5 + 1.6 (Vinculação) + 1.7 + 1.8 (Dashboard)
Semana 5: 1.9 + 1.10 (Execução)
Semana 6: 1.11 (Perfil) + 1.12 (Deploy) + 1.13 (QA)
Semana 7 (Buffer): Deploy final, bugs, otimizações
```

#### Critério Final de Conclusão MVP
- ✅ Todos os 13 checkpoints completados
- ✅ App funcionando em produção
- ✅ Zero bugs críticos
- ✅ Performance aceitável
- ✅ Documentação atualizada
- ✅ Pronto para beta testing com usuários reais

---

## 🎁 FASE 2: Valor Agregado - 4 semanas (Futuro)

Após MVP em produção, implementar:

### 2.1 Notificações
- [ ] Email (registro, reset, novo treino)
- [ ] In-app notifications
- [ ] Push notifications (futuro - mobile)

### 2.2 Relatórios e Analytics
- [ ] Dashboard do personal (progresso dos alunos)
- [ ] Gráficos de evolução (aluno)
- [ ] Relatórios de frequência

### 2.3 Gestão de Alunos
- [ ] Importar alunos em lote (CSV)
- [ ] Histórico de modificações
- [ ] Notas/anotações do personal

### 2.4 Progressão Automática
- [ ] Sugestão de próxima meta
- [ ] Treinos progressivos
- [ ] Avisos quando aluno não treina

### 2.5 Fotos e Mídia
- [ ] Upload de fotos (antes/depois)
- [ ] Galeria de aluno
- [ ] Fotos dos exercícios

### Tempo Estimado: **4-6 semanas** (160-240 horas)

---

## 🚀 FASE 3+: Futuro - 6+ semanas

### 3.1 App Mobile (React Native ou Flutter)
- [ ] Versão iOS
- [ ] Versão Android
- [ ] Sincronização com web

### 3.2 Integrações Externas
- [ ] Apple Health / Google Fit
- [ ] Wearables (Apple Watch, etc)
- [ ] Integração com câmera

### 3.3 Admin Dashboard
- [ ] Gestão de personals
- [ ] Gestão de alunos
- [ ] Relatórios de negócio
- [ ] Pagamentos / Subscriptions

### 3.4 Marketplace/Comunidade
- [ ] Treinos pré-definidos
- [ ] Share de treinos
- [ ] Desafios entre alunos

### Tempo Estimado: **6+ semanas** (240+ horas)

---

## 📋 Checklist de Verificação

### Antes de Começar Código

- [ ] Todos os documentos (.md) revisados e aprovados
- [ ] Stack tecnológico confirmado
- [ ] Repositório Git criado
- [ ] Equipe/pessoas definidas
- [ ] Timeline alinhada com stakeholders
- [ ] Plano de deploy definido

### Durante o Desenvolvimento

- [ ] Commits regulares e bem mensagizados
- [ ] PRs com code review
- [ ] Documentação atualizada
- [ ] Testes passando
- [ ] Sem warnings/erros no console

### Antes de Deploy

- [ ] Todos os testes passando
- [ ] QA manual completo
- [ ] Performance verificada
- [ ] Segurança auditada
- [ ] Backup strategy definido
- [ ] Plano de rollback pronto

### Após Deploy

- [ ] Monitorar logs e erros
- [ ] Verificar performance em produção
- [ ] Recolher feedback de usuários
- [ ] Preparar fase 2

---

## 🎯 Métricas de Sucesso

### MVP v1.0
- ✅ Zero bugs críticos em produção
- ✅ Carregamento < 2 segundos
- ✅ 99% uptime
- ✅ Responsivo em mobile/tablet/desktop
- ✅ Código coberto (testes) >= 50%

### FASE 2
- ✅ Relatórios funcionando corretamente
- ✅ Notificações entregues
- ✅ User engagement aumentado

### FASE 3+
- ✅ App mobile estável
- ✅ Integrações com APIs externas
- ✅ Admin dashboard pronto

---

## 🛠️ Ferramentas e Recursos

### Desenvolvimento
- **Git:** GitHub / GitLab
- **IDE:** VS Code
- **API Testing:** Postman / Insomnia
- **Database:** MySQL Workbench / phpMyAdmin
- **Design:** Figma (já temos!)

### DevOps
- **Containerização:** Docker
- **Orquestração:** Docker Compose (MVP), Kubernetes (futuro)
- **Hosting:** DigitalOcean / AWS / Heroku / Render
- **CI/CD:** GitHub Actions / GitLab CI

### Monitoramento
- **Logs:** Papertrail / CloudWatch
- **APM:** New Relic / DataDog (futuro)
- **Errors:** Sentry (futuro)
- **Uptime:** UptimeRobot

### Comunicação
- **Projeto:** GitHub Issues / Linear (futuro)
- **Chat:** Slack / Discord
- **Docs:** Notion / Confluence (futuro)

---

## 📞 Contatos e Responsabilidades

| Função | Responsável | Email |
|--------|------------|-------|
| Product Owner | - | - |
| Tech Lead | - | - |
| Backend Dev | - | - |
| Frontend Dev | - | - |
| DevOps/Infra | - | - |
| QA/Tester | - | - |

*Preencher conforme necessário*

---

## 🎓 Referências

- 📄 [Casos de Uso](./specs/useCases.md)
- 🎨 [UI/UX](./specs/ui-ux.md)
- 🏗️ [Arquitetura](./specs/architecture.md)
- 🗄️ [Modelagem de Dados](./specs/data-modeling.md)
- 📄 [Figma Design](https://www.figma.com/design/R8pdk6BolGnxQlTGsiUZUk/Pedro-Henrique)

---

**Versão:** 1.0  
**Data:** 2026-12-18  
**Status:** Pronto para Kickoff

**Let's build! 🚀**
