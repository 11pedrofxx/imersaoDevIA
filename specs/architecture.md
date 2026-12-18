# Arquitetura - Academia Training App

---

## 1. Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTE (Browser/Mobile)              │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │             Frontend - React JS (SPA)                   │ │
│  │  ├─ Pages (Auth, Dashboard, Treinos, etc)              │ │
│  │  ├─ Components (Buttons, Cards, Forms, etc)            │ │
│  │  ├─ Hooks (Custom hooks para lógica)                   │ │
│  │  ├─ Context/State Management                           │ │
│  │  ├─ Services (API calls)                               │ │
│  │  └─ Utils (Helpers, formatters)                        │ │
│  └────────────────────────────────────────────────────────┘ │
│                            ↓                                  │
│                    HTTP/HTTPS (REST API)                     │
│                            ↓                                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │
┌─────────────────────────────────────────────────────────────┐
│                      SERVIDOR (Backend)                      │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │          Backend - Node JS + Express                   │ │
│  │  ├─ Routes (endpoints da API)                          │ │
│  │  ├─ Controllers (lógica de requisição)                 │ │
│  │  ├─ Services (lógica de negócio)                       │ │
│  │  ├─ Middleware (auth, validation, error handling)      │ │
│  │  ├─ Models/Repositories (acesso a dados)               │ │
│  │  └─ Utils (helpers, validators)                        │ │
│  └────────────────────────────────────────────────────────┘ │
│                            ↓                                  │
│                    MySQL Protocol                            │
│                            ↓                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │            Database - MySQL 8.0+                       │ │
│  │  ├─ Tables (users, personals, students, etc)           │ │
│  │  ├─ Relationships (FK, constraints)                    │ │
│  │  ├─ Indexes (performance)                              │ │
│  │  └─ Triggers (audit, etc - opcional)                   │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Stack Técnico

### 2.1 Frontend (React JS)

| Ferramenta | Versão | Propósito |
|-----------|--------|----------|
| **React** | 18.x | UI framework |
| **React Router** | 6.x | Roteamento SPA |
| **Axios** ou **Fetch** | - | HTTP client |
| **Context API** | Built-in | State management (MVP) |
| **React Hooks** | Built-in | Lógica de componentes |
| **CSS/SCSS** | - | Estilos (ou CSS-in-JS) |
| **Vite** | 4.x | Build tool (alternativa a CRA) |
| **npm/yarn** | Latest | Package manager |

**Dependências Secundárias (Consideradas):**
- `date-fns`: Manipulação de datas
- `react-icons`: Ícones SVG
- `clsx` ou `classnames`: Gestão de classes CSS
- `zod` ou `yup`: Validação de formulários
- `react-toastify`: Notificações/toasts

### 2.2 Backend (Node JS)

| Ferramenta | Versão | Propósito |
|-----------|--------|----------|
| **Node JS** | 18.x ou 20.x | Runtime |
| **Express** | 4.x | Web framework |
| **MySQL2/Promise** | 3.x | MySQL driver (async) |
| **bcryptjs** | 2.x | Hash de senhas |
| **jsonwebtoken** | 9.x | Autenticação JWT |
| **dotenv** | 16.x | Variáveis de ambiente |
| **cors** | 2.x | CORS middleware |
| **helmet** | 7.x | Segurança HTTP |
| **joi** ou **zod** | Latest | Validação de dados |
| **npm** | Latest | Package manager |

**Dependências Secundárias (Consideradas):**
- `express-validator`: Validação integrada
- `morgan`: Logging HTTP
- `multer`: Upload de arquivos (futuro)
- `nodemailer`: Envio de emails (futuro)
- `bull`: Job queue (futuro)
- `redis`: Cache (futuro)

### 2.3 Banco de Dados

| Ferramenta | Versão | Propósito |
|-----------|--------|----------|
| **MySQL** | 8.0+ | RDBMS |
| **phpMyAdmin** | Latest | GUI management (dev) |
| **MySQL Workbench** | Latest | Design e management |

### 2.4 Ambiente de Desenvolvimento

| Ferramenta | Propósito |
|-----------|----------|
| **Git** | Controle de versão |
| **VS Code** | Editor |
| **Postman/Insomnia** | Testes de API |
| **Docker** (opcional) | Containerização |

---

## 3. Estrutura do Projeto

### 3.1 Estrutura Geral

```
academia-training-app/
├── frontend/                 # React SPA
│   ├── public/
│   ├── src/
│   │   ├── pages/           # Páginas/Telas
│   │   ├── components/      # Componentes reutilizáveis
│   │   ├── hooks/           # Custom hooks
│   │   ├── context/         # Context API
│   │   ├── services/        # Chamadas à API
│   │   ├── styles/          # CSS/SCSS global
│   │   ├── utils/           # Funções auxiliares
│   │   ├── App.jsx          # Componente raiz
│   │   └── main.jsx         # Entry point
│   ├── package.json
│   ├── vite.config.js       # Se usar Vite
│   └── .env.example
│
├── backend/                  # Node JS + Express
│   ├── src/
│   │   ├── routes/          # Endpoints da API
│   │   ├── controllers/      # Lógica de requisição
│   │   ├── services/         # Lógica de negócio
│   │   ├── models/           # Data models
│   │   ├── middleware/       # Middleware customizado
│   │   ├── utils/            # Funções auxiliares
│   │   ├── validators/       # Validação de dados
│   │   ├── config/           # Configurações
│   │   ├── database/         # Conexão e queries
│   │   └── app.js            # App setup (Express)
│   ├── server.js             # Entry point
│   ├── package.json
│   └── .env.example
│
├── database/                 # Scripts MySQL
│   ├── schema.sql            # Schema do banco
│   ├── migrations/           # Migrações (futuro)
│   └── seeds/                # Dados iniciais (futuro)
│
├── docs/                     # Documentação
│   ├── API.md                # API endpoints
│   ├── SETUP.md              # Instruções de setup
│   └── DEPLOYMENT.md         # Deployment guide
│
└── .gitignore
```

---

## 4. Frontend (React JS)

### 4.1 Estrutura de Pastas Detalhada

```
frontend/src/
├── pages/
│   ├── auth/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPersonalPage.jsx
│   │   ├── RegisterStudentPage.jsx
│   │   ├── RegisterStudentCodePage.jsx
│   │   └── ForgotPasswordPage.jsx
│   ├── personal/
│   │   ├── DashboardPage.jsx           # Meus Treinos
│   │   ├── CreateWorkoutPage.jsx
│   │   ├── EditWorkoutPage.jsx
│   │   ├── MyStudentsPage.jsx
│   │   └── StudentDetailsPage.jsx
│   ├── student/
│   │   ├── DashboardPage.jsx           # Meus Treinos
│   │   ├── WorkoutDetailsPage.jsx
│   │   ├── ExecuteWorkoutPage.jsx
│   │   ├── WorkoutSummaryPage.jsx
│   │   ├── MyRecordsPage.jsx
│   │   ├── RecordDetailsPage.jsx
│   │   └── HistoryPage.jsx
│   ├── common/
│   │   ├── ProfilePage.jsx
│   │   ├── NotFoundPage.jsx
│   │   └── ErrorPage.jsx
│   └── index.js
│
├── components/
│   ├── common/
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   ├── Input.jsx
│   │   ├── Modal.jsx
│   │   ├── Toast.jsx
│   │   ├── Spinner.jsx
│   │   ├── Header.jsx
│   │   ├── Sidebar.jsx
│   │   └── Footer.jsx
│   ├── forms/
│   │   ├── LoginForm.jsx
│   │   ├── RegisterForm.jsx
│   │   ├── WorkoutForm.jsx
│   │   ├── ExerciseForm.jsx
│   │   └── ProfileForm.jsx
│   ├── cards/
│   │   ├── WorkoutCard.jsx
│   │   ├── StudentCard.jsx
│   │   ├── RecordCard.jsx
│   │   └── ExerciseCard.jsx
│   ├── lists/
│   │   ├── StudentList.jsx
│   │   ├── WorkoutList.jsx
│   │   ├── ExerciseList.jsx
│   │   └── HistoryList.jsx
│   └── index.js
│
├── hooks/
│   ├── useAuth.js            # Context de autenticação
│   ├── useFetch.js            # Fetch genérico
│   ├── useForm.js             # Gestão de formulário
│   ├── useToast.js            # Notificações
│   └── useWorkout.js          # Lógica de treino (opcional)
│
├── context/
│   ├── AuthContext.jsx        # Contexto de autenticação
│   ├── WorkoutContext.jsx     # Contexto de treinos (opcional)
│   └── AppContext.jsx         # Contexto geral (opcional)
│
├── services/
│   ├── api.js                 # Configuração do Axios
│   ├── authService.js         # Endpoints de auth
│   ├── workoutService.js      # Endpoints de treino
│   ├── studentService.js      # Endpoints de aluno
│   ├── personalService.js     # Endpoints de personal
│   └── recordService.js       # Endpoints de records
│
├── styles/
│   ├── global.css
│   ├── variables.css          # Cores, fonts, spacing
│   ├── components.css
│   └── responsive.css
│
├── utils/
│   ├── formatters.js          # Formatação de dados
│   ├── validators.js          # Validação client-side
│   ├── constants.js           # Constantes (rotas, etc)
│   ├── localStorage.js        # Funções de storage
│   └── errorHandler.js        # Tratamento de erros
│
├── App.jsx
├── main.jsx
└── index.css
```

### 4.2 Fluxo de Dados Frontend

```
User Action
    ↓
Page/Component
    ↓
Hook (useAuth, useFetch, etc)
    ↓
Context (AuthContext, etc) ← State global
    ↓
Service (authService, workoutService, etc)
    ↓
API (HTTP Request to Backend)
    ↓
Response → Update State
    ↓
Re-render Component
    ↓
UI Updated
```

### 4.3 Padrões Frontend

#### Componentes Funcionais com Hooks
- Todos os componentes serão **functional components**
- Use **React Hooks** (useState, useEffect, useContext, etc)
- Custom hooks para lógica reutilizável

#### State Management
- **MVP**: Context API + useState
- **Futuro**: Redux ou Zustand (se necessário)

#### Autenticação
- JWT token armazenado em **localStorage**
- Token enviado em header `Authorization: Bearer <token>`
- Refresh token para renovação de sessão
- Protected routes usando PrivateRoute component

#### Roteamento
- React Router v6
- Lazy loading de pages (React.lazy)
- Fallback ao carregar páginas

#### Requisições HTTP
- Axios com interceptadores
- Configuração centralizada em `api.js`
- Error handling global
- Loading states

---

## 5. Backend (Node JS + Express)

### 5.1 Estrutura de Pastas Detalhada

```
backend/src/
├── routes/
│   ├── auth.js               # POST /register, POST /login, etc
│   ├── workouts.js           # GET/POST/PUT/DELETE treinos
│   ├── exercises.js          # GET/POST/PUT/DELETE exercícios
│   ├── students.js           # GET/POST estudantes
│   ├── personals.js          # GET/POST personals
│   ├── records.js            # GET records
│   ├── users.js              # GET/PUT perfil
│   └── index.js              # Consolidar todas as rotas
│
├── controllers/
│   ├── authController.js      # Lógica de auth
│   ├── workoutController.js   # Lógica de treino
│   ├── exerciseController.js  # Lógica de exercício
│   ├── studentController.js   # Lógica de aluno
│   ├── personalController.js  # Lógica de personal
│   ├── recordController.js    # Lógica de records
│   └── userController.js      # Lógica de perfil
│
├── services/
│   ├── authService.js         # Negócio: register, login
│   ├── workoutService.js      # Negócio: CRUD treinos
│   ├── exerciseService.js     # Negócio: CRUD exercícios
│   ├── studentService.js      # Negócio: alunos
│   ├── personalService.js     # Negócio: personals
│   ├── recordService.js       # Negócio: records
│   ├── userService.js         # Negócio: perfil
│   └── codeService.js         # Negócio: vinculação via código
│
├── models/
│   ├── User.js                # Schema/queries do usuário
│   ├── Personal.js            # Schema/queries de personal
│   ├── Student.js             # Schema/queries de aluno
│   ├── Workout.js             # Schema/queries de treino
│   ├── Exercise.js            # Schema/queries de exercício
│   ├── PersonalStudent.js      # Schema/queries de relação
│   ├── WorkoutExecution.js     # Schema/queries de execução
│   └── Record.js              # Schema/queries de record
│
├── middleware/
│   ├── authMiddleware.js      # Verificar JWT
│   ├── roleMiddleware.js      # Verificar role (personal/student)
│   ├── errorHandler.js        # Tratamento de erros global
│   ├── requestLogger.js       # Log de requisições
│   └── validation.js          # Validação de dados
│
├── validators/
│   ├── authValidator.js       # Validações de auth
│   ├── workoutValidator.js    # Validações de treino
│   ├── exerciseValidator.js   # Validações de exercício
│   ├── studentValidator.js    # Validações de aluno
│   └── personalValidator.js   # Validações de personal
│
├── utils/
│   ├── jwt.js                 # Funções JWT
│   ├── password.js            # Hash/compare senha
│   ├── validators.js          # Validadores customizados
│   ├── errorHandler.js        # Classes de erro
│   ├── constants.js           # Constantes
│   ├── logger.js              # Sistema de log
│   └── email.js               # Funções de email (futuro)
│
├── config/
│   ├── database.js            # Pool MySQL
│   ├── environment.js         # Variáveis de ambiente
│   └── constants.js           # Configurações globais
│
├── database/
│   ├── connection.js          # Setup da conexão
│   ├── pool.js                # Pool de conexões
│   └── queries.js             # Queries reutilizáveis (opcional)
│
└── app.js                     # Setup do Express
```

### 5.2 Exemplo de Estrutura de Rota

```
Route: POST /api/auth/register
  ↓
Middleware: validation() → validar request body
  ↓
Controller: authController.register()
  ↓
Service: authService.registerUser()
  ↓
Model: User.create()
  ↓
Database: MySQL INSERT
  ↓
Response: JSON com token JWT
```

### 5.3 Fluxo de Requisição Backend

```
HTTP Request
    ↓
Express Router (match route)
    ↓
Middleware (auth, validation, etc)
    ↓
Controller (extract data, call service)
    ↓
Service (business logic)
    ↓
Model (database query)
    ↓
MySQL Query
    ↓
Response → Serialize
    ↓
Middleware (error handler if error)
    ↓
HTTP Response (JSON)
```

### 5.4 Padrões Backend

#### Autenticação
- **JWT (JSON Web Tokens)**
  - Access token: Expiração 1 hora
  - Refresh token: Expiração 7 dias (armazenado no DB)
- **Middleware** para verificar token em routes protegidas
- **Role-based access control** (personal vs student)

#### Validação
- Validar **entrada do usuário** em todas as requisições
- Usar **joi** ou **zod** para schemas
- Validação no middleware antes de chegar ao controller

#### Tratamento de Erros
- Classes de erro customizadas (ValidationError, NotFoundError, etc)
- Middleware centralizado de error handling
- Resposta padrão de erro: `{ error: "message", status: code }`

#### Logging
- Morgan para HTTP logging
- Winston ou similar para logging de aplicação
- Diferentes níveis: error, warn, info, debug

#### CORS
- Configurado no Express
- Permitir origin do frontend (configurável via .env)

#### Segurança
- **Helmet**: Headers de segurança
- **bcryptjs**: Hash de senhas
- **Rate limiting** (futuro)
- **SQL injection prevention**: Use prepared statements
- **HTTPS** em produção

---

## 6. Banco de Dados (MySQL)

A especificação completa da modelagem de dados, incluindo schema, índices, constraints, tipos de dados, queries importantes e scripts SQL, está documentada em:

📄 **[`data-modeling.md`](./data-modeling.md)**

Consulte esse arquivo para:
- Diagrama Entidade-Relacionamento (ER)
- Especificação detalhada de todas as 9 tabelas
- Índices estratégicos (30+) e justificativas
- Constraints e validações por coluna
- Tipos de dados e charset
- Queries importantes (relatórios, CRUD)
- Scripts SQL prontos para executar
- Monitoramento, backup e maintenance

### 6.1 Visão Rápida

**9 Tabelas principais:**
1. `users` - Usuários do sistema
2. `personals` - Personal trainers
3. `students` - Alunos
4. `personal_student` - Relacionamento N:M com rastreamento de código
5. `workouts` - Treinos
6. `exercises` - Exercícios dentro do treino
7. `workout_executions` - Histórico de execuções
8. `exercise_records` - Detalhes de cada exercício executado
9. `exercise_best_records` - Records pessoais (DeNormalizada para performance)

**Características principais:**
- ✅ Normalização 3NF
- ✅ 12 Foreign Keys com CASCADE
- ✅ 30+ índices estratégicos
- ✅ Charset utf8mb4 + Collation unicode_ci
- ✅ UNIQUE constraints em emails e códigos
- ✅ Timestamps automáticos (created_at, updated_at)
- ✅ Enums para campos com valores pré-definidos

---

## 7. API RESTful

### 7.1 Endpoints - Autenticação

| Método | Endpoint | Descrição | Auth |
|--------|----------|-----------|------|
| POST | `/api/auth/register/personal` | Registrar Personal | Não |
| POST | `/api/auth/register/student` | Registrar Aluno | Não |
| POST | `/api/auth/login` | Login | Não |
| POST | `/api/auth/refresh` | Refresh token | Não (precisa de refresh token) |
| POST | `/api/auth/logout` | Logout | Sim |
| POST | `/api/auth/forgot-password` | Solicitar reset | Não |
| POST | `/api/auth/reset-password` | Reset senha | Não |

### 7.2 Endpoints - Treinos

| Método | Endpoint | Descrição | Role |
|--------|----------|-----------|------|
| GET | `/api/workouts` | Listar meus treinos | Personal |
| POST | `/api/workouts` | Criar treino | Personal |
| GET | `/api/workouts/:id` | Detalhes do treino | Personal/Student |
| PUT | `/api/workouts/:id` | Editar treino | Personal |
| DELETE | `/api/workouts/:id` | Deletar treino | Personal |
| PATCH | `/api/workouts/:id/status` | Mudar status (ativo/inativo) | Personal |

### 7.3 Endpoints - Exercícios

| Método | Endpoint | Descrição | Role |
|--------|----------|-----------|------|
| GET | `/api/workouts/:workoutId/exercises` | Listar exercícios | Personal/Student |
| POST | `/api/workouts/:workoutId/exercises` | Adicionar exercício | Personal |
| PUT | `/api/exercises/:id` | Editar exercício | Personal |
| DELETE | `/api/exercises/:id` | Deletar exercício | Personal |

### 7.4 Endpoints - Vinculação

| Método | Endpoint | Descrição | Role |
|--------|----------|-----------|------|
| POST | `/api/personals/link-student` | Vincular aluno (via código) | Student |
| POST | `/api/personals/unlink-student/:personalId` | Desagregar de personal | Student |
| POST | `/api/personals/generate-code` | Gerar novo código | Personal |
| GET | `/api/personals/my-code` | Ver meu código | Personal |
| GET | `/api/personals/my-students` | Listar meus alunos | Personal |
| DELETE | `/api/personals/remove-student/:studentId` | Remover aluno | Personal |

### 7.5 Endpoints - Execução e Records

| Método | Endpoint | Descrição | Role |
|--------|----------|-----------|------|
| POST | `/api/workouts/:id/execute` | Iniciar execução | Student |
| POST | `/api/executions/:executionId/record` | Registrar exercício | Student |
| POST | `/api/executions/:executionId/finish` | Finalizar execução | Student |
| GET | `/api/records` | Meus records | Student |
| GET | `/api/records/:exerciseId` | Detalhes do record | Student |
| GET | `/api/executions/history` | Histórico de execuções | Student |

### 7.6 Endpoints - Perfil

| Método | Endpoint | Descrição | Role |
|--------|----------|-----------|------|
| GET | `/api/users/profile` | Meu perfil | Autenticado |
| PUT | `/api/users/profile` | Atualizar perfil | Autenticado |
| POST | `/api/users/change-password` | Mudar senha | Autenticado |
| GET | `/api/personals/:id/progress` | Progresso do aluno | Personal |

---

## 8. Fluxo de Autenticação

### 8.1 Registro e Login

```
Frontend (Register)
  ↓
POST /api/auth/register/personal ou /register/student
  ↓ (Backend)
Validar dados
  ↓
Verificar email único
  ↓
Hash da senha
  ↓
Criar user + personal/student
  ↓
Gerar JWT tokens (access + refresh)
  ↓
Salvar refresh token no DB
  ↓
Retornar tokens ao frontend
  ↓ (Frontend)
Armazenar tokens em localStorage
  ↓
Redirecionar para dashboard
```

### 8.2 Requisições Autenticadas

```
Frontend
  ↓
Enviar requisição com header: Authorization: Bearer <access_token>
  ↓ (Backend)
Middleware: authMiddleware.verifyToken()
  ↓
Validar JWT
  ↓
Extrair userId do token
  ↓
Verificar expiração
  ↓
Se válido → Continuar
  ↓
Se expirado → Usar refresh token para renovar
  ↓ (ou retornar 401 e forçar novo login)
Controller processa a requisição
```

### 8.3 Refresh Token Flow

```
Acesso expirado
  ↓
Frontend intercepta 401
  ↓
POST /api/auth/refresh com refresh_token
  ↓ (Backend)
Validar refresh token
  ↓
Verificar no DB
  ↓
Se válido → Gerar novo access token
  ↓
Retornar novo token
  ↓ (Frontend)
Atualizar localStorage
  ↓
Reenviar requisição original com novo token
```

---

## 9. Segurança

### 9.1 Medidas de Segurança

| Área | Medida |
|------|--------|
| **Senhas** | Hash com bcryptjs (salt rounds: 10) |
| **JWT** | HS256 com secret key forte |
| **HTTPS** | Obrigatório em produção |
| **CORS** | Whitelist de origins |
| **Headers** | Helmet.js (X-Frame-Options, etc) |
| **SQL Injection** | Prepared statements (mysql2/promise) |
| **Rate Limiting** | Futuro (npm `express-rate-limit`) |
| **XSS** | Sanitização no frontend, CSP headers |
| **CSRF** | Tokens CSRF em formulários (futuro) |
| **Validação** | Validação server-side em todas as rotas |
| **Variáveis Sensíveis** | .env file, não commitar |
| **Logging** | Não logar senhas, tokens, etc |

### 9.2 Variáveis de Ambiente

```env
# Backend
NODE_ENV=development
PORT=5000
DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_NAME=academia_training
DATABASE_USER=root
DATABASE_PASSWORD=senha_forte
JWT_SECRET=chave_secreta_muito_longa_e_complexa
JWT_REFRESH_SECRET=chave_refresh_secreta_diferente
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000

# Frontend
VITE_API_URL=http://localhost:5000/api
VITE_ENV=development
```

---

## 10. Deployment e DevOps

### 10.1 Ambientes

#### Desenvolvimento
- Rodando localmente
- MySQL local
- Sem HTTPS (em desenvolvimento pode usar HTTP)
- Logs verbosos

#### Staging
- Deploy em servidor
- MySQL em servidor
- HTTPS
- Semelhante à produção

#### Produção
- Deploy em servidor cloud (Heroku, AWS, DigitalOcean, etc)
- MySQL managed (RDS, Cloud SQL, etc)
- HTTPS obrigatório
- Backups diários
- Monitoring e alertas

### 10.2 CI/CD (Futuro)

- GitHub Actions ou GitLab CI
- Testes automáticos
- Build automático
- Deploy automático

### 10.3 Containerização (Obrigatória)

Docker será utilizado para **todas as partes da aplicação** (frontend, backend, database).

#### Backend Dockerfile

```dockerfile
# Backend Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiar package files
COPY package*.json ./

# Instalar dependências
RUN npm install --only=production

# Copiar código
COPY . .

# Expor porta
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Iniciar aplicação
CMD ["npm", "start"]
```

#### Frontend Dockerfile

```dockerfile
# Frontend - Build Stage
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Frontend - Serve Stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

#### Docker Compose (Local Development)

```yaml
version: '3.8'

services:
  # MySQL Database
  db:
    image: mysql:8.0
    container_name: academia_db
    environment:
      MYSQL_ROOT_PASSWORD: root_password
      MYSQL_DATABASE: academia_training
      MYSQL_USER: app_user
      MYSQL_PASSWORD: app_password
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ./database/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    networks:
      - academia_network
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 20s
      retries: 10

  # Backend API
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: academia_backend
    environment:
      NODE_ENV: development
      PORT: 5000
      DATABASE_HOST: db
      DATABASE_PORT: 3306
      DATABASE_NAME: academia_training
      DATABASE_USER: app_user
      DATABASE_PASSWORD: app_password
      JWT_SECRET: dev_secret_key_change_in_production
    ports:
      - "5000:5000"
    depends_on:
      db:
        condition: service_healthy
    volumes:
      - ./backend:/app
      - /app/node_modules
    networks:
      - academia_network
    command: npm run dev

  # Frontend
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: academia_frontend
    environment:
      VITE_API_URL: http://localhost:5000/api
    ports:
      - "3000:80"
    depends_on:
      - backend
    networks:
      - academia_network

volumes:
  mysql_data:

networks:
  academia_network:
    driver: bridge
```

#### Scripts de Deploy com Docker

**Production Docker Compose** (`docker-compose.prod.yml`):
```yaml
version: '3.8'

services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: ${DB_NAME}
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD}
    ports:
      - "3306:3306"
    volumes:
      - mysql_prod_data:/var/lib/mysql
      - ./database/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    networks:
      - academia_prod_network
    restart: always
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 20s
      retries: 10

  backend:
    image: academia_backend:latest
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    container_name: academia_backend_prod
    environment:
      NODE_ENV: production
      PORT: 5000
      DATABASE_HOST: db
      DATABASE_PORT: 3306
      DATABASE_NAME: ${DB_NAME}
      DATABASE_USER: ${DB_USER}
      DATABASE_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - "5000:5000"
    depends_on:
      db:
        condition: service_healthy
    networks:
      - academia_prod_network
    restart: always

  frontend:
    image: academia_frontend:latest
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    container_name: academia_frontend_prod
    environment:
      VITE_API_URL: https://api.example.com
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - academia_prod_network
    restart: always

volumes:
  mysql_prod_data:

networks:
  academia_prod_network:
    driver: bridge
```

#### Comandos Docker Essenciais

```bash
# Development
docker-compose up                    # Iniciar tudo
docker-compose down                  # Parar tudo
docker-compose logs -f backend       # Ver logs do backend
docker-compose exec backend npm test # Executar testes

# Build para produção
docker build -f backend/Dockerfile.prod -t academia_backend:latest ./backend
docker build -f frontend/Dockerfile.prod -t academia_frontend:latest ./frontend

# Push para registry
docker tag academia_backend:latest myregistry.azurecr.io/academia_backend:latest
docker push myregistry.azurecr.io/academia_backend:latest

# Deploy em servidor
docker-compose -f docker-compose.prod.yml up -d
```

#### Estrutura de Arquivos Docker

```
projeto/
├── backend/
│   ├── Dockerfile          # Development
│   ├── Dockerfile.prod     # Production (multi-stage, otimizado)
│   └── .dockerignore
├── frontend/
│   ├── Dockerfile          # Development
│   ├── Dockerfile.prod     # Production (multi-stage)
│   ├── nginx.conf          # Config nginx
│   └── .dockerignore
├── docker-compose.yml      # Development
├── docker-compose.prod.yml # Production
└── .env.example
```

#### Considerações de Segurança Docker

- ✅ Usar imagens Alpine para reduzir tamanho
- ✅ Não executar como root (criar usuário)
- ✅ Usar secrets do Docker para dados sensíveis
- ✅ Healthchecks em todos os serviços
- ✅ Limitar recursos (CPU, memória)
- ✅ Volume seguro para dados (MySQL)
- ✅ Network isolada (bridge network)
- ✅ Logs centralizados

#### Exemplo com Limites de Recursos

```yaml
backend:
  # ...
  deploy:
    resources:
      limits:
        cpus: '1'
        memory: 512M
      reservations:
        cpus: '0.5'
        memory: 256M
```

---

## 11. Performance e Escalabilidade

### 11.1 Otimizações Backend

- **Connection pooling**: Usar pool de conexões MySQL
- **Caching**: Redis para sessões/dados frequentes (futuro)
- **Pagination**: Implementar em listagens
- **Lazy loading**: Dados sob demanda
- **Indexes**: Índices em foreign keys e campos de busca
- **Query optimization**: Evitar N+1 queries

### 11.2 Otimizações Frontend

- **Code splitting**: Lazy load pages com React.lazy
- **Bundle size**: Tree-shaking, minificação
- **Caching**: Service workers (futuro)
- **Image optimization**: Compressed, next-gen formats
- **CSS**: Minimal, bem estruturado
- **Network**: Requisições mínimas, batch quando possível

### 11.3 Escalabilidade

- **Monolito vs Microserviços**: MVP começa monolito, pode evoluir
- **Load balancing**: Adicionar quando necessário
- **Database replication**: Futuro
- **Queue de jobs**: Bull/RabbitMQ (futuro)

---

## 12. Testes

### 12.1 Estratégia de Testes

| Tipo | Ferramenta | Cobertura |
|------|-----------|-----------|
| **Unit** | Jest | Utilities, validators, services |
| **Integration** | Jest + Supertest | Endpoints da API |
| **E2E** | Cypress | Fluxos do usuário |
| **Performance** | Lighthouse, K6 | Carregamento, tempo |

### 12.2 MVP vs Futuro

**MVP:**
- Testes manuais de fluxo
- Testes de API com Postman/Insomnia

**Futuro:**
- Testes automáticos (unit, integration, e2e)
- Coverage mínimo de 70%

---

## 13. Monitoramento e Logs

### 13.1 Logs

- **Backend**: Morgan (HTTP) + Winston (aplicação)
- **Frontend**: Console logs (desenvolvimento)
- **Database**: Slow query log

### 13.2 Monitoramento (Futuro)

- **Uptime**: UptimeRobot ou similar
- **APM**: New Relic, DataDog, etc
- **Errors**: Sentry
- **Analytics**: Google Analytics ou Mixpanel

---

## 14. Considerações Futuras

1. **Google OAuth**: Integração mais completa com Google
2. **Notificações**: Email, push notifications
3. **Upload de Arquivos**: Fotos, documentos
4. **Integração com Wearables**: Apple Health, Google Fit
5. **App Mobile**: React Native
6. **Admin Dashboard**: Painel de administração
7. **Analytics Avançada**: Gráficos de progressão
8. **Suporte Multilingue**: i18n
9. **Rate Limiting**: Proteção contra abuso
10. **Cache Distribuído**: Redis

---

## 15. Referências e Links

- [Express Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [REST API Design](https://restfulapi.net/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)

---

**Versão:** 1.0  
**Data:** 2026-12-18  
**Status:** Pronto para Implementação
