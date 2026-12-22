# 🏋️ Academia Training App

Aplicação completa para gerenciamento de treinos em academia, conectando Personal Trainers e Alunos.

**Status:** MVP funcional (Fase 1 implementada e em QA). O deploy em produção está preparado (`deploy/`), mas ainda não foi feito.

---

## 🎯 Visão Geral

A Academia Training App permite que:
- **Personal Trainers** criem e gerenciem treinos para seus alunos
- **Alunos** se vinculem a personals via código, vejam treinos e registrem execuções
- **Sistema de Records** rastreia o melhor desempenho de cada aluno por exercício

---

## 🛠️ Stack Tecnológico

- **Frontend:** React 18 + Vite + React Router
- **Backend:** Node.js + Express + MySQL2
- **Database:** MySQL 8.0
- **Containerização:** Docker + Docker Compose
- **Autenticação:** JWT (JSON Web Tokens)

---

## 📋 Pré-requisitos

- Docker 20.10+
- Docker Compose 2.0+
- Node.js 20+ (para desenvolvimento local sem Docker)
- Git

---

## 🚀 Quick Start com Docker (Recomendado)

### 1. Clone o repositório
```bash
git clone <repository-url>
cd imersaoDevIA
```

### 2. Configure variáveis de ambiente

**Backend:**
```bash
cp backend/.env.example backend/.env
```

**Frontend:**
```bash
cp frontend/.env.example frontend/.env
```

### 3. Inicie com Docker Compose
```bash
docker-compose up -d
```

Isso vai:
- ✅ Criar MySQL database com schema
- ✅ Build e iniciar backend (porta 5000)
- ✅ Build e iniciar frontend (porta 3000)

### 4. Acesse a aplicação

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api
- **Health Check:** http://localhost:5000/health

---

## 🏗️ Desenvolvimento Local (Sem Docker)

### Backend Setup

```bash
cd backend

# Instalar dependências
npm install

# Configurar .env
cp .env.example .env
# Editar .env com credenciais do MySQL

# Rodar em desenvolvimento (com nodemon)
npm run dev

# Ou rodar em produção
npm start
```

**Backend vai rodar em:** http://localhost:5000

### Frontend Setup

```bash
cd frontend

# Instalar dependências
npm install

# Configurar .env
cp .env.example .env

# Rodar em desenvolvimento
npm run dev

# Build para produção
npm run build
```

**Frontend vai rodar em:** http://localhost:3000

---

## 🧪 Testes

Os testes do backend usam o executor nativo do Node (`node --test`), sem dependências extras.

```bash
cd backend

npm run test:unit          # validadores, regra de record, catálogo, limitador, JWT (não precisa de banco)
npm run test:integration   # API completa com MySQL: auth, autorização, treinos, vínculo, execução, perfil, catálogo, segurança
npm test                   # os dois
```

Os testes de integração sobem a API no próprio processo e **criam usuários novos a cada execução**.
Aponte `DATABASE_*` (ou o `backend/.env`) para um banco de **teste**, nunca para o de produção.
Para criar um banco de teste do zero: `docker compose up -d db` (usa o `database/schema.sql`).

O CI (`.github/workflows/ci.yml`) roda lint, build, os testes do backend, um teste de fumaça (`deploy/smoke.js`) e o build das imagens de produção.

---

## 📂 Estrutura do Projeto

```
imersaoDevIA/
├── backend/                    # Node.js + Express API
│   ├── src/
│   │   ├── routes/            # Endpoints da API
│   │   ├── controllers/        # Lógica de requisição
│   │   ├── services/           # Lógica de negócio
│   │   ├── models/             # Modelos de dados
│   │   ├── middleware/         # Middleware
│   │   ├── validators/         # Validação de dados
│   │   ├── utils/              # Funções auxiliares
│   │   ├── config/             # Configurações
│   │   └── database/           # Conexão DB
│   ├── tests/                 # unit/ (sem banco) e integration/ (API + MySQL)
│   ├── Dockerfile
│   ├── Dockerfile.prod
│   ├── package.json
│   └── .env.example
│
├── frontend/                   # React + Vite SPA
│   ├── src/
│   │   ├── pages/             # Páginas/Telas
│   │   ├── components/        # Componentes reutilizáveis
│   │   ├── hooks/             # Custom hooks
│   │   ├── context/           # Context API
│   │   ├── services/          # Chamadas à API
│   │   ├── styles/            # CSS global
│   │   └── utils/             # Funções auxiliares
│   ├── Dockerfile
│   ├── Dockerfile.prod
│   ├── nginx.conf
│   ├── package.json
│   └── .env.example
│
├── database/
│   ├── schema.sql             # Script de criação do DB (instalações novas)
│   └── migrations/            # Alterações para bancos já existentes (aplicar uma vez, em ordem)
│
├── deploy/                    # Produção: Caddyfile (HTTPS), backup do MySQL, teste de fumaça e guia
│
├── specs/
│   ├── useCases.md           # Casos de uso
│   ├── ui-ux.md              # Design system e UI
│   ├── architecture.md       # Arquitetura técnica
│   └── data-modeling.md      # Modelagem de dados
│
├── docker-compose.yml        # Orquestração de containers (desenvolvimento)
├── docker-compose.prod.yml   # Produção: Caddy + frontend + backend + MySQL + backup
├── .github/workflows/ci.yml  # CI
├── specs/roadmap.md          # Plano de implementação
└── README.md                 # Este arquivo
```

---

## 📚 Documentação

Consulte os arquivos em `specs/`:

- **[Casos de Uso](./specs/useCases.md)** - Fluxos de usuário detalhados
- **[UI/UX](./specs/ui-ux.md)** - Design system, componentes, telas
- **[Arquitetura](./specs/architecture.md)** - Stack técnico, estrutura
- **[Modelagem de Dados](./specs/data-modeling.md)** - Schema, índices, queries
- **[RoadMap](./specs/roadmap.md)** - Plano de implementação fase por fase
- **[Deploy em produção](./deploy/README.md)** - Docker, HTTPS, backup e teste de fumaça

---

## 🗄️ Database

### Conexão Local (Docker)

```
Host: localhost
Port: 3306
Database: academia_training
User: app_user
Password: app_password
```

### Acessar MySQL Container

```bash
docker exec -it academia_db_dev mysql -u app_user -p academia_training
```

### Visualizar com phpMyAdmin (Adicionar ao compose)

```yaml
phpmyadmin:
  image: phpmyadmin
  container_name: academia_phpmyadmin
  environment:
    PMA_HOST: db
    PMA_USER: app_user
    PMA_PASSWORD: app_password
  ports:
    - "8080:80"
  depends_on:
    - db
```

---

## 🔐 Segurança

- ✅ Senhas com bcrypt
- ✅ JWT para autenticação
- ✅ CORS configurado
- ✅ Helmet para headers seguros (API) e CSP no frontend (nginx)
- ✅ Validação server-side (Joi) e consultas SQL parametrizadas
- ✅ Isolamento por dono: cada usuário só acessa os próprios dados (respostas 404)
- ✅ Limite de tentativas no login e no cadastro (ligado por padrão em produção; veja `deploy/README.md`)
- ✅ Segredos JWT obrigatórios em produção
- ✅ Variáveis sensíveis em .env

**Limitações conhecidas:** o logout encerra a sessão só no cliente (os tokens não são revogados no servidor e o access token vale até expirar, 1h); não há recuperação de senha por e-mail; o token fica no `localStorage`.

**Importante:** Altere as variáveis sensíveis antes de fazer deploy em produção!

---

## 🐳 Docker Commands

### Ver status dos containers
```bash
docker-compose ps
```

### Ver logs
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db
```

### Parar containers
```bash
docker-compose down
```

### Remover dados (cuidado!)
```bash
docker-compose down -v
```

### Rebuild containers
```bash
docker-compose up --build
```

---

## 📝 Commits e Branches

### Branch Strategy
- `main` - Produção
- `develop` - Desenvolvimento
- `feature/*` - Novas features
- `fix/*` - Bug fixes

### Exemplo de commit
```bash
git checkout -b feature/login
# ... faça mudanças ...
git add .
git commit -m "feat: implementar login com JWT"
git push origin feature/login
# Abra um Pull Request
```

---

## 🚀 Deploy

### Production Checklist

Antes de fazer deploy:
- [ ] Todos os testes passando
- [ ] Variáveis de ambiente configuradas
- [ ] Database backup pronto
- [ ] SSL/HTTPS configurado
- [ ] Plano de rollback definido

### Deploy com Docker

```bash
# Build images
docker build -f backend/Dockerfile.prod -t academia_backend:latest ./backend
docker build -f frontend/Dockerfile.prod -t academia_frontend:latest ./frontend

# Push para registry (AWS ECR, Docker Hub, etc)
docker push academia_backend:latest
docker push academia_frontend:latest

# Deploy em servidor
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🆘 Troubleshooting

### Porta 3000 ou 5000 já em uso

```bash
# Matar processo na porta
lsof -i :3000
kill -9 <PID>

# Ou mudar porta no docker-compose.yml
```

### Database connection error

```bash
# Verificar se MySQL está pronto
docker-compose logs db

# Aguardar healthcheck passar
docker-compose ps  # Ver status
```

### Node modules não instalados

```bash
# Remover node_modules e reinstalar
docker-compose exec backend npm ci
docker-compose exec frontend npm ci
```

### Limpar tudo e recomeçar

```bash
docker-compose down -v
docker system prune -a
docker-compose up -d --build
```

---

## 📞 Contato e Suporte

Para dúvidas ou sugestões sobre o projeto, consulte a documentação em `specs/`.

---

## 📄 Licença

MIT

---

## 🎉 Pronto para começar!

```bash
# Inicie com Docker
docker-compose up -d

# Veja os logs
docker-compose logs -f

# Acesse
# Frontend: http://localhost:3000
# Backend: http://localhost:5000/api
```

**Bem-vindo à Academia Training App! 🚀**

---

**Última atualização:** 2026-12-18  
**FASE:** 0 (Setup Inicial)
