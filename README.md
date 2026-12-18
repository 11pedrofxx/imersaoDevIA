# 🏋️ Academia Training App

Aplicação completa para gerenciamento de treinos em academia, conectando Personal Trainers e Alunos.

**Status:** Em desenvolvimento (FASE 0 - Setup Inicial)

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
│   ├── Dockerfile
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
│   ├── nginx.conf
│   ├── package.json
│   └── .env.example
│
├── database/
│   └── schema.sql             # Script de criação do DB
│
├── specs/
│   ├── useCases.md           # Casos de uso
│   ├── ui-ux.md              # Design system e UI
│   ├── architecture.md       # Arquitetura técnica
│   └── data-modeling.md      # Modelagem de dados
│
├── docker-compose.yml        # Orquestração de containers
├── roadmap.md                # Plano de implementação
└── README.md                 # Este arquivo
```

---

## 📚 Documentação

Consulte os arquivos em `specs/`:

- **[Casos de Uso](./specs/useCases.md)** - Fluxos de usuário detalhados
- **[UI/UX](./specs/ui-ux.md)** - Design system, componentes, telas
- **[Arquitetura](./specs/architecture.md)** - Stack técnico, estrutura
- **[Modelagem de Dados](./specs/data-modeling.md)** - Schema, índices, queries
- **[RoadMap](./roadmap.md)** - Plano de implementação fase por fase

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
- ✅ Helmet para headers seguros
- ✅ Validação server-side
- ✅ Variáveis sensíveis em .env

**Importante:** Altere as variáveis sensíveis antes de fazer deploy em produção!

---

## 🧪 Testes

### Backend
```bash
cd backend
npm test
```

### Frontend
```bash
cd frontend
npm test
```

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
