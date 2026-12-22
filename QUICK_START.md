# 🚀 Quick Start Guide - Academia Training App

**Comece em 5 minutos!**

---

## ⚡ Início Rápido (Com Docker)

### 1️⃣ Verificar Pré-requisitos
```bash
# Verificar Docker
docker --version
# Deve mostrar: Docker version 20.10+ ✅

# Verificar Docker Compose
docker-compose --version
# Deve mostrar: Docker Compose version 2.0+ ✅
```

### 2️⃣ Iniciar Tudo
```bash
cd c:/Users/ph730/OneDrive/Desktop/imersaoDevIA

# Inicie os containers
docker-compose up -d

# Aguarde ~30 segundos para tudo estar pronto
# (MySQL precisa de tempo para inicializar)
```

### 3️⃣ Verificar Status
```bash
# Ver status dos containers
docker-compose ps

# Deve mostrar:
# academia_db_dev        MySQL        (healthy ✅)
# academia_backend_dev   Node/Express (running ✅)
# academia_frontend_dev  Nginx        (running ✅)
```

### 4️⃣ Testar Conexões
```bash
# Health check do backend
curl http://localhost:5000/health
# Resposta: { status: 'ok', timestamp: '...' }

# Frontend
# Abra no navegador: http://localhost:3000
# Deve mostrar página em branco com "Bem-vindo à Academia Training App"
```

---

## 🔍 Ver Logs

```bash
# Backend logs
docker-compose logs -f backend

# Frontend logs
docker-compose logs -f frontend

# MySQL logs
docker-compose logs -f db

# Todos os logs
docker-compose logs -f
```

---

## 🛑 Parar Tudo

```bash
# Parar containers (mantém dados)
docker-compose down

# Parar e remover dados (cuidado!)
docker-compose down -v
```

---

## 💾 Acessar Database

```bash
# Entrar no MySQL container
docker exec -it academia_db_dev mysql -u app_user -p academia_training

# Senha: app_password

# Ver tabelas
SHOW TABLES;

# Sair
exit
```

---

## 🔧 Desenvolvimento Local (Sem Docker)

### Backend
```bash
cd backend

# Instalar
npm install

# Configurar
cp .env.example .env
# Editar .env com suas credenciais MySQL

# Rodar
npm run dev
# Backend em: http://localhost:5000
```

### Frontend
```bash
cd frontend

# Instalar
npm install

# Configurar
cp .env.example .env

# Rodar
npm run dev
# Frontend em: http://localhost:3000
```

---

## 📚 Documentação

| Documento | O Quê |
|-----------|-------|
| [README.md](./README.md) | Documentação completa |
| [roadmap.md](./specs/roadmap.md) | Plano de fases |
| [specs/useCases.md](./specs/useCases.md) | Fluxos de usuário |
| [specs/ui-ux.md](./specs/ui-ux.md) | Design system |
| [specs/architecture.md](./specs/architecture.md) | Arquitetura técnica |
| [specs/data-modeling.md](./specs/data-modeling.md) | Modelagem de dados |

---

## 🆘 Problemas Comuns

### "Port 3000 already in use"
```bash
# Matar processo na porta
lsof -i :3000
kill -9 <PID>

# Ou mudar porta em docker-compose.yml
```

### "Cannot connect to database"
```bash
# Aguardar MySQL inicializar
docker-compose logs db

# Se ainda não está pronto, aguarde mais alguns segundos
sleep 30
docker-compose restart backend
```

### "node_modules not found"
```bash
# Reinstalar dependências
docker-compose exec backend npm ci
docker-compose exec frontend npm ci
```

### Remover tudo e começar novamente
```bash
# Para tudo
docker-compose down -v

# Remove images
docker rmi academia_backend:latest academia_frontend:latest

# Recria tudo
docker-compose up -d --build
```

---

## 📋 Checklist - Tudo Funcionando?

- [ ] Docker rodando: `docker ps` mostra 3 containers
- [ ] Backend pronto: `curl http://localhost:5000/health` retorna JSON
- [ ] Frontend pronto: Abrir http://localhost:3000 no navegador
- [ ] Database pronto: `docker-compose logs db` mostra "ready for connections"
- [ ] Logs limpos: Sem erros em `docker-compose logs`

---

## 🎯 Próximo Passo

Comece a implementar **FASE 1: Autenticação**

Consulte `specs/roadmap.md` para ver o plano completo.

---

**Pronto? Vamos começar! 🚀**

```bash
docker-compose up -d
```
