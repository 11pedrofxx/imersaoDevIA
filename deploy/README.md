# Deploy em produção

Pilha: **Caddy** (HTTPS automático) → **frontend** (nginx) e **backend** (API) → **MySQL**, com **backup diário**.
App e API ficam no mesmo domínio (`/api`), então não há CORS entre eles.

## Requisitos
- Servidor Linux com Docker e Docker Compose v2.
- Um domínio com registro DNS **A** apontando para o servidor.
- Portas **80** e **443** liberadas (o Let's Encrypt usa a 80 para validar o certificado).

## Primeiro deploy
```bash
git clone https://github.com/11pedrofxx/imersaoDevIA.git && cd imersaoDevIA
cp .env.prod.example .env.prod      # preencha DOMAIN, senhas e segredos (openssl rand -hex 32)
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```
O primeiro start do banco cria as tabelas (`database/schema.sql`) e pode levar alguns minutos.
O backend se recusa a subir em produção sem `JWT_SECRET` e `JWT_REFRESH_SECRET`.

## Atualizar
Rode nesta ordem (o `alias` só encurta o comando):
```bash
alias dc='docker compose --env-file .env.prod -f docker-compose.prod.yml'
dc restart db-backup                 # gera um dump do banco agora, antes de mexer
git pull
dc build && dc run --rm migrate && dc up -d
```
O `&&` importa: se uma migração falhar, a sequência para e a **versão antiga continua no ar**.
Se você rodar direto `dc up -d --build` e a migração falhar, o backend antigo já terá sido removido e o app
fica fora do ar até o problema ser resolvido.

## Migrações do banco
O `schema.sql` só roda em banco vazio (e já nasce com todas as migrações registradas). Em um banco que já existe,
as mudanças ficam em `database/migrations/` e são aplicadas pelo serviço `migrate`, uma única vez cada, em ordem.
O que já foi aplicado fica na tabela `schema_migrations`. O backend só sobe se o `migrate` terminar bem.
```bash
dc run --rm migrate node src/scripts/migrate.js status       # aplicadas e pendentes
dc run --rm migrate node src/scripts/migrate.js baseline 3   # só para banco anterior a este controle
```
- **Banco sem registro** (criado antes do controle): o `migrate` se recusa a rodar. Informe com `baseline N` o número
  da última migração que ele já tem (0 = nenhuma). Não chute: repetir uma migração pode alterar dados
  (a 006 reatribui todos os treinos a todos os alunos).
- **Se uma migração falhar**: o MySQL não desfaz mudanças de estrutura. Veja no log o que chegou a ser aplicado,
  corrija (ou restaure o dump) e rode de novo.

## Operação
```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f backend
```

## E-mail (recuperação de senha e avisos)
O backend envia e-mail de boas-vindas, o link de **recuperação de senha** (válido por 60 minutos, uso único) e o aviso de **novo treino** para o aluno (que pode desligar em Notificações).
Configure o SMTP do seu provedor no `.env.prod` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`).
**Sem `SMTP_HOST` nenhum e-mail é enviado** (a API avisa no log) e a recuperação de senha não funciona: configure antes de abrir para usuários.
Os links usam `https://DOMINIO` (variável `DOMAIN`). Pedidos de redefinição são limitados a 5 por IP + e-mail por hora (`FORGOT_RATE_LIMIT_MAX`). Importações de alunos por CSV (que enviam convites) são limitadas a 10 por personal por hora (`IMPORT_RATE_LIMIT_MAX`).

## Limite de tentativas (força bruta)
Em produção o backend limita o login a 10 tentativas por IP + e-mail e 100 por IP a cada 15 minutos, e o cadastro a 20 por IP por hora (resposta `429` com `Retry-After`).
Atrás do Caddy o IP real vem de `X-Forwarded-For` (o backend confia em 1 proxy; ajuste com `TRUST_PROXY_HOPS`).
Para mudar: `LOGIN_RATE_LIMIT_MAX`, `LOGIN_IP_RATE_LIMIT_MAX`, `REGISTER_RATE_LIMIT_MAX` e `AUTH_RATE_LIMIT_WINDOW_MS`
(valor `0` desliga). Fora de produção os limites ficam desligados por padrão.
Os contadores ficam na memória de um processo, o que vale enquanto houver uma única instância do backend.

## Teste de fumaça
Percorre registro, login, treino, vínculo e execução. Cria usuários `smoke-*@example.com`:
```bash
node deploy/smoke.js https://SEU_DOMINIO
```

## Backup e restauração
O serviço `db-backup` grava `academia_training-AAAAMMDD-HHMMSS.sql.gz` no volume `db_backups`
(intervalo e retenção em `BACKUP_INTERVAL_HOURS` e `BACKUP_RETENTION_DAYS`).
**Está na mesma máquina do banco**: copie periodicamente para outro lugar.

```bash
# listar
docker compose --env-file .env.prod -f docker-compose.prod.yml exec db-backup ls -la /backups
# restaurar (substitui o conteúdo do banco)
docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T db-backup zcat /backups/ARQUIVO.sql.gz \
  | docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
```

Aviso de alunos parados: roda a cada 6 horas dentro do backend (instância única). `INACTIVITY_DAYS` (padrão 7, mínimo 3) define quantos dias sem treinar disparam o aviso; `INACTIVITY_CHECK=0` desliga.
