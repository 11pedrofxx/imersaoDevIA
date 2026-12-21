# Modelagem de Dados - Academia Training App

---

## 1. Visão Geral do Modelo de Dados

A aplicação Academia Training App utiliza um modelo **relacional normalizado** em MySQL 8.0+, seguindo as melhores práticas de design de banco de dados.

### 1.1 Objetivos do Modelo

- ✅ **Integridade**: Constraints e validações garantem dados consistentes
- ✅ **Performance**: Índices estratégicos para queries eficientes
- ✅ **Escalabilidade**: Estrutura preparada para crescimento
- ✅ **Normalização**: Eliminar redundância (3NF)
- ✅ **Flexibilidade**: Suportar evoluções futuras

### 1.2 Princípios Adotados

1. **Primary Keys**: Todo registro tem ID único autoincrementado
2. **Foreign Keys**: Relacionamentos com integridade referencial
3. **Timestamps**: Rastreamento de criação/atualização
4. **Soft Deletes**: Futuro (manter histórico)
5. **Enums**: Usar para campos com valores pré-definidos
6. **Not Null**: Apenas campos obrigatórios
7. **Unique Constraints**: Email, código do personal
8. **Índices**: Em FKs, campos de busca, ordenação

---

## 2. Diagrama Entidade-Relacionamento (ER)

```
┌─────────────────────────────────────────────────────────────────┐
│                        DIAGRAMA ER                              │
└─────────────────────────────────────────────────────────────────┘

                          ┌──────────────┐
                          │    users     │
                          ├──────────────┤
                          │ id (PK)      │
                          │ email (UQ)   │
                          │ password_hash│
                          │ name         │
                          │ type (enum)  │
                          │ created_at   │
                          │ updated_at   │
                          └──────┬───────┘
                                 │
                    ┌────────────┴────────────┐
                    │ 1:1 Relationship       │
                    │ (type determines)      │
                    │                        │
            ┌───────▼─────────┐    ┌────────▼────────┐
            │   personals     │    │    students     │
            ├─────────────────┤    ├─────────────────┤
            │ id (PK)         │    │ id (PK)         │
            │ user_id (FK)    │    │ user_id (FK)    │
            │ code (UQ)       │    │ height          │
            │ specialty       │    │ weight          │
            │ created_at      │    │ created_at      │
            └────────┬────────┘    └────────┬────────┘
                     │                     │
                     │ 1:N               │ 1:N
                     │                   │
                     │       ┌───────────┴────────────┐
                     │       │                        │
                     │   ┌───▼──────────────────────┐ │
                     └──▶│ personal_student (N:M)   │◀┘
                        ├────────────────────────┤
                        │ personal_id (FK,PK)    │
                        │ student_id (FK,PK)     │
                        │ code_used (enum)       │
                        │ linked_at              │
                        └──────────────────────┘

            ┌───────────────────────────────────────┐
            │          workouts                     │
            ├───────────────────────────────────────┤
            │ id (PK)                               │
            │ personal_id (FK) ─────────────────┐  │
            │ name                              │  │
            │ period (enum: week|month)         │  │
            │ description                       │  │
            │ status (enum: active|inactive)    │  │
            │ created_at                        │  │
            │ updated_at                        │  │
            └────────────┬──────────────────────┘  │
                         │ 1:N                     │
                         │                         │
            ┌────────────▼────────────────────┐   │
            │      exercises                  │   │
            ├─────────────────────────────────┤   │
            │ id (PK)                         │   │
            │ workout_id (FK)                 │   │
            │ name                            │   │
            │ min_series                      │   │
            │ min_reps                        │   │
            │ notes                           │   │
            │ order                           │   │
            │ created_at                      │   │
            └────────────┬────────────────────┘   │
                         │ 1:N                     │
                         │                         │
            ┌────────────▼─────────────────────────▼──────┐
            │      workout_executions                     │
            ├─────────────────────────────────────────────┤
            │ id (PK)                                     │
            │ student_id (FK) ───────────────────┐       │
            │ workout_id (FK)                    │       │
            │ executed_at                        │       │
            │ duration (segundos)                │       │
            │ created_at                         │       │
            └───────────┬────────────────────────┼───────┘
                        │ 1:N                    │
                        │                        │
            ┌───────────▼────────────────────┐  │
            │   exercise_records (Detalhes)  │  │
            ├────────────────────────────────┤  │
            │ id (PK)                        │  │
            │ execution_id (FK)              │  │
            │ exercise_id (FK)               │  │
            │ series_done                    │  │
            │ reps_done                      │  │
            │ load (kg)                      │  │
            │ notes                          │  │
            │ created_at                     │  │
            └────────────────────────────────┘  │
                                                 │
            ┌────────────────────────────────┐  │
            │ exercise_best_records (Records)   │
            │ (DeNormalizado para performance)  │
            ├────────────────────────────────┤  │
            │ student_id (FK) ◀──────────────┼──┘
            │ exercise_id (FK)               │
            │ best_reps                      │
            │ best_load                      │
            │ record_date                    │
            └────────────────────────────────┘
```

---

## 3. Especificação Detalhada das Tabelas

### 3.1 Tabela: `users`

**Descrição:** Usuários do sistema (Personal Trainers e Alunos)

**Estrutura:**

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type ENUM('personal', 'student') NOT NULL,
  email_notifications TINYINT(1) NOT NULL DEFAULT 1,  -- 1 = recebe e-mails de aviso (novo treino); e-mails de conta sempre são enviados
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Índices
  UNIQUE KEY uk_email (email),
  KEY idx_type (type),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE | Email único para login |
| `password_hash` | VARCHAR(255) | NOT NULL | Hash bcrypt da senha |
| `name` | VARCHAR(255) | NOT NULL | Nome completo |
| `type` | ENUM | NOT NULL | 'personal' ou 'student' |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação |
| `updated_at` | TIMESTAMP | DEFAULT NOW | Data de última atualização |

**Validações:**
- Email: Válido e único
- Password: Mínimo 8 caracteres (antes do hash)
- Name: 2-255 caracteres
- Type: Apenas 'personal' ou 'student'

**Índices:**
- `uk_email`: Para busca por email (login)
- `idx_type`: Para filtrar por tipo
- `idx_created_at`: Para ordenação e range queries

**Relacionamentos:**
- 1:1 com `personals` (se type='personal')
- 1:1 com `students` (se type='student')

---

### 3.2 Tabela: `personals`

**Descrição:** Dados específicos de Personal Trainers

**Estrutura:**

```sql
CREATE TABLE personals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  code VARCHAR(50) NOT NULL UNIQUE,
  specialty VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign Key
  CONSTRAINT fk_personals_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  UNIQUE KEY uk_code (code),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `user_id` | INT | FK, UNIQUE, NOT NULL | Referência ao usuário |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL | Código para vinculação (reutilizável) |
| `specialty` | VARCHAR(255) | NULL | Especialidade (ex: "Musculação", "CrossFit") |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação da conta |
| `updated_at` | TIMESTAMP | DEFAULT NOW | Data de última atualização |

**Validações:**
- user_id: Deve existir em `users`
- code: 6-50 caracteres, alfanumérico, único
- specialty: 0-255 caracteres (opcional)

**Índices:**
- `uk_code`: Busca por código (vinculação de alunos)
- `idx_created_at`: Ordenação histórica

**Relacionamentos:**
- 1:1 com `users` (FK)
- 1:N com `workouts` (personalidade cria treinos)
- N:M com `students` via `personal_student`

**Notas de Negócio:**
- Código é gerado na criação e nunca muda (apenas novo código pode ser gerado)
- Um novo código não desvincula alunos existentes
- Alunos vinculados com código antigo continuam vinculados

---

### 3.3 Tabela: `students`

**Descrição:** Dados específicos de Alunos

**Estrutura:**

```sql
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  height DECIMAL(5, 2),
  weight DECIMAL(6, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign Key
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `user_id` | INT | FK, UNIQUE, NOT NULL | Referência ao usuário |
| `height` | DECIMAL(5,2) | NULL | Altura em metros (ex: 1.80) |
| `weight` | DECIMAL(6,2) | NULL | Peso em kg (ex: 85.50) |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação da conta |
| `updated_at` | TIMESTAMP | DEFAULT NOW | Última atualização |

**Validações:**
- user_id: Deve existir em `users`
- height: 1.0 - 2.50 metros (opcional)
- weight: 30 - 300 kg (opcional)

**Índices:**
- `idx_created_at`: Ordenação e range queries

**Relacionamentos:**
- 1:1 com `users` (FK)
- N:M com `personals` via `personal_student`
- 1:N com `workout_executions` (aluno executa treinos)
- 1:N com `exercise_best_records` (aluno tem records)

---

### 3.4 Tabela: `personal_student` (Relacionamento N:M)

**Descrição:** Relacionamento entre Personals e Students. Rastreia qual código foi usado para vinculação.

**Estrutura:**

```sql
CREATE TABLE personal_student (
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  code_used VARCHAR(50) NOT NULL,
  linked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Composite Primary Key
  PRIMARY KEY (personal_id, student_id),
  
  -- Foreign Keys
  CONSTRAINT fk_personal_student_personal FOREIGN KEY (personal_id) 
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_personal_student_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_code_used (code_used),
  KEY idx_linked_at (linked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `personal_id` | INT | FK, PK | ID do personal |
| `student_id` | INT | FK, PK | ID do aluno |
| `code_used` | VARCHAR(50) | NOT NULL | Qual código foi usado para vincular |
| `linked_at` | TIMESTAMP | DEFAULT NOW | Data de vinculação |

**Validações:**
- personal_id: Deve existir em `personals`
- student_id: Deve existir em `students`
- code_used: Deve corresponder ao código do personal
- Não há duplicate (personal, student)

**Índices:**
- `PRIMARY KEY (personal_id, student_id)`: Busca rápida de relação
- `idx_code_used`: Auditoria de qual código foi usado
- `idx_linked_at`: Histórico de vinculações por data

**Lógica de Negócio:**
- Quando aluno se vincula com código ABC123, registra `code_used = 'ABC123'`
- Se personal gerar novo código (XYZ789), alunos antigos permanecem com code_used = 'ABC123'
- Desvinculação remove a linha da tabela
- Deleção de personal ou aluno cascata

---

### 3.5 Tabela: `workouts`

**Descrição:** Treinos criados por Personals

**Estrutura:**

```sql
CREATE TABLE workouts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  period ENUM('week', 'month') NOT NULL,
  reference_month DATE NULL,             -- mensal: dia 1 do mês do calendário; NULL no semanal
  description TEXT,
  status ENUM('active', 'inactive', 'archived') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign Key
  CONSTRAINT fk_workouts_personal FOREIGN KEY (personal_id) 
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_personal_id (personal_id),
  KEY idx_status (status),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `personal_id` | INT | FK, NOT NULL | Personal que criou |
| `name` | VARCHAR(255) | NOT NULL | Nome (ex: "Treino Semana 1") |
| `period` | ENUM | NOT NULL | 'week' ou 'month' |
| `reference_month` | DATE | NULL | Treino mensal: primeiro dia do mês do calendário (padrão: mês atual). NULL no semanal. Trocar o período ou o mês tira dos dias os itens afetados |
| `description` | TEXT | NULL | Descrição/notas |
| `status` | ENUM | NOT NULL, DEFAULT 'active' | 'active', 'inactive', 'archived' |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação |
| `updated_at` | TIMESTAMP | DEFAULT NOW | Última atualização |

**Validações:**
- personal_id: Deve existir em `personals`
- name: 1-255 caracteres, não vazio
- period: Apenas 'week' ou 'month'
- status: 'active', 'inactive', 'archived'

**Índices:**
- `idx_personal_id`: Listar treinos do personal
- `idx_status`: Filtrar treinos ativos/inativos
- `idx_created_at`: Ordenação cronológica

**Relacionamentos:**
- N:1 com `personals` (FK)
- 1:N com `exercises` (treino tem exercícios)
- 1:N com `workout_executions` (alunos executam)

---

### 3.6 Tabela: `exercises`

**Descrição:** Itens de um Treino: exercícios de musculação (`type = 'strength'`) e itens de cardio (`type = 'cardio'`). Os dois compartilham a mesma sequência (`order`), então reordenar e remover funcionam igual para ambos.

**Estrutura:**

```sql
CREATE TABLE exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workout_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,            -- musculação: nome do exercício; cardio: modalidade
  type ENUM('strength', 'cardio') NOT NULL DEFAULT 'strength',
  day_index TINYINT NULL,                -- dia do calendário: 1-7 (seg-dom) no semanal, 1-31 no mensal; NULL = sem dia
  min_series INT NULL,                   -- só musculação
  min_reps INT NULL,                     -- só musculação
  duration_min INT NULL,                 -- só cardio (obrigatório no cardio)
  distance_km DECIMAL(6, 2) NULL,        -- só cardio (opcional)
  intensity VARCHAR(100) NULL,           -- só cardio (opcional): PSE, velocidade, inclinação
  target_hr INT NULL,                    -- só cardio (opcional): FC alvo em bpm
  cardio_moment ENUM('warmup', 'post_workout', 'separate_session') NULL,
  notes TEXT,
  `order` INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  -- Foreign Key
  CONSTRAINT fk_exercises_workout FOREIGN KEY (workout_id)
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,

  -- Integridade por tipo
  CONSTRAINT chk_exercises_type CHECK (
    (type = 'strength' AND min_series IS NOT NULL AND min_reps IS NOT NULL)
    OR (type = 'cardio' AND duration_min IS NOT NULL)
  ),

  -- Índices
  KEY idx_workout_id (workout_id),
  KEY idx_order (`order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `workout_id` | INT | FK, NOT NULL | Treino que contém |
| `name` | VARCHAR(255) | NOT NULL | Nome (ex: "Supino") ou modalidade de cardio (ex: "Esteira") |
| `type` | ENUM | NOT NULL, DEFAULT 'strength' | `strength` (musculação) ou `cardio` |
| `day_index` | TINYINT | NULL | Dia do calendário do treino: 1-7 (segunda a domingo) no semanal; 1-31 (dia do mês) no mensal; NULL = sem dia |
| `min_series` | INT | NULL | Séries mínimas (ex: 3). Só musculação |
| `min_reps` | INT | NULL | Repetições mínimas (ex: 10). Só musculação |
| `duration_min` | INT | NULL | Duração em minutos. Só cardio |
| `distance_km` | DECIMAL(6,2) | NULL | Distância em km (opcional). Só cardio |
| `intensity` | VARCHAR(100) | NULL | PSE, velocidade ou inclinação (opcional). Só cardio |
| `target_hr` | INT | NULL | Frequência cardíaca alvo em bpm (opcional). Só cardio |
| `cardio_moment` | ENUM | NULL | `warmup` (aquecimento), `post_workout` (pós-treino) ou `separate_session` (sessão separada). Só cardio |
| `notes` | TEXT | NULL | Notas/dicas (ex: "Manter forma") |
| `order` | INT | NOT NULL | Sequência no treino (1, 2, 3...) |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação |

**Validações:**
- workout_id: Deve existir em `workouts`
- name: 1-255 caracteres
- min_series: 1-20 (obrigatório na musculação; proibido no cardio)
- min_reps: 1-100 (obrigatório na musculação; proibido no cardio)
- duration_min: 1-600 (obrigatório no cardio; proibido na musculação)
- distance_km: 0,1-1000 (opcional, só cardio)
- intensity: até 100 caracteres (opcional, só cardio)
- target_hr: 40-230 bpm (opcional, só cardio)
- cardio_moment: aquecimento, pós-treino ou sessão separada (padrão no cadastro: pós-treino)
- type não muda depois de criado
- day_index: 1-7 no treino semanal; 1 até o número de dias do mês de referência no mensal (checado no serviço); `CHECK` do banco garante 1-31. Índice `idx_workout_day (workout_id, day_index)`
- A ordem (`order`) é única por treino e a reordenação troca só com itens do mesmo dia
- order: Único por workout, >= 1

**Índices:**
- `idx_workout_id`: Listar exercícios de um treino
- `idx_order`: Ordenar exercícios na sequência

**Relacionamentos:**
- N:1 com `workouts` (FK)
- 1:N com `exercise_records` (aluno registra execução)
- 1:N com `exercise_best_records` (aluno tem record)

---

### 3.6.1 Tabela: `exercise_catalog`

**Descrição:** Biblioteca de exercícios que o Personal usa para montar treinos (musculação e modalidades de cardio). É só um catálogo de consulta: ao adicionar um item ao treino, o nome é copiado para `exercises` (não há FK).

**Estrutura:**

```sql
CREATE TABLE exercise_catalog (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  main_group VARCHAR(50) NOT NULL,       -- Peito, Costas, Ombros, Braços, Pernas, Core, Cardio
  subgroup VARCHAR(100) NULL,            -- Peitoral, Dorsais, Quadríceps, Posterior, Glúteos, Panturrilha, Bíceps, Tríceps...
  type ENUM('strength', 'cardio') NOT NULL DEFAULT 'strength',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_exercise_catalog_name (name),
  KEY idx_exercise_catalog_group (main_group, subgroup)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Carga:** a fonte dos dados é `backend/src/data/exerciseCatalog.js`. O backend grava a tabela no boot (upsert por `name`), então novos exercícios entram nesse arquivo e aparecem após reiniciar a API. Bancos criados antes desta tabela precisam da migration `database/migrations/001_catalogo_e_cardio.sql`.

**Grupos e subgrupos:**

| Grupo principal | Subgrupos |
|-----------------|-----------|
| Peito | Peitoral |
| Costas | Dorsais, Trapézio, Lombar |
| Ombros | Deltoides |
| Braços | Bíceps, Antebraço, Tríceps |
| Pernas | Quadríceps, Posterior, Glúteos, Panturrilha |
| Core | Abdômen |
| Cardio | (sem subgrupo; `type = 'cardio'`) |

---

### 3.6.2 Tabelas: `notifications` e `password_reset_tokens`

**`notifications`** — avisos dentro do app (UC016).

```sql
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL,        -- student_linked, workout_completed, workout_created, workout_reactivated
  title VARCHAR(255) NOT NULL,
  body VARCHAR(500) NULL,
  link VARCHAR(255) NULL,           -- rota do app aberta ao clicar (ex.: /meus-treinos/12)
  read_at TIMESTAMP NULL,           -- NULL = não lida
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  KEY idx_notifications_user (user_id, read_at, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- Cada usuário só acessa as próprias linhas. A lista traz as 50 mais recentes.

**`password_reset_tokens`** — recuperação de senha (UC015).

```sql
CREATE TABLE password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,     -- SHA-256 do token enviado por e-mail (o token em si nunca é guardado)
  expires_at DATETIME NOT NULL,     -- UTC; validade de 60 minutos
  used_at DATETIME NULL,            -- preenchido ao usar ou ao ser invalidado por um pedido novo
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reset_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_reset_token_hash (token_hash),
  KEY idx_reset_tokens_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- Token utilizável: `used_at IS NULL AND expires_at > UTC_TIMESTAMP()`. Pedido novo e senha redefinida invalidam os tokens abertos do usuário.
- Convite de aluno importado (UC018) usa a mesma tabela, com validade de 7 dias.

### 3.6.3 Tabelas: `student_notes` e `student_history`

**`student_notes`** — anotações privadas do personal sobre um aluno (UC018). O aluno nunca as vê e cada personal só acessa as próprias.

```sql
CREATE TABLE student_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  body VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notes_personal FOREIGN KEY (personal_id) REFERENCES personals(id) ON DELETE CASCADE,
  CONSTRAINT fk_notes_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  KEY idx_notes_personal_student (personal_id, student_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**`student_history`** — histórico de modificações do aluno na visão do personal.

```sql
CREATE TABLE student_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  type VARCHAR(40) NOT NULL,   -- linked, imported, removed_by_personal, unlinked_by_student, note_added, note_edited, note_removed
  detail VARCHAR(255) NULL,    -- trecho (80 caracteres) da anotação, quando é o caso
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_personal FOREIGN KEY (personal_id) REFERENCES personals(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  KEY idx_history_personal_student (personal_id, student_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- O histórico não é apagado quando o vínculo acaba: se o aluno voltar, o personal vê o que aconteceu antes.

### 3.6.4 Coluna `exercises.progression_step` (progressão automática, UC019)

`progression_step DECIMAL(5,2) NULL`, só em exercícios de musculação (`CHECK` de 0 a 50):
`NULL` = automático (1 kg abaixo de 20 kg, 2,5 kg a partir daí); `0` = sem sugestão; `> 0` = kg somados quando o aluno bate a meta.
A sugestão em si não é gravada: é calculada a partir do último treino finalizado do aluno no exercício.

---

### 3.7 Tabela: `workout_executions`

**Descrição:** Histórico de execuções de treino por alunos

**Estrutura:**

```sql
CREATE TABLE workout_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  workout_id INT NOT NULL,
  executed_at TIMESTAMP NOT NULL,
  duration INT,
  day_index TINYINT NULL,                -- dia do calendário executado; NULL = treino sem calendário
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign Keys
  CONSTRAINT fk_executions_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_executions_workout FOREIGN KEY (workout_id) 
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_student_id (student_id),
  KEY idx_executed_at (executed_at),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `student_id` | INT | FK, NOT NULL | Aluno que executou |
| `workout_id` | INT | FK, NOT NULL | Treino que foi executado |
| `executed_at` | TIMESTAMP | NOT NULL | Data/hora de início |
| `duration` | INT | NULL | Duração em segundos |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de criação do registro |

**Validações:**
- student_id: Deve existir em `students`
- workout_id: Deve existir em `workouts`
- executed_at: Datetime válido
- duration: 0-14400 segundos (0-4 horas)

**Índices:**
- `idx_student_id`: Histórico de execução do aluno
- `idx_executed_at`: Range queries por período
- `idx_created_at`: Ordenação cronológica

**Relacionamentos:**
- N:1 com `students` (FK)
- N:1 com `workouts` (FK)
- 1:N com `exercise_records` (detalhes de cada exercício)

---

### 3.8 Tabela: `exercise_records`

**Descrição:** Detalhes de cada exercício em uma execução de treino

**Estrutura:**

```sql
CREATE TABLE exercise_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  execution_id INT NOT NULL,
  exercise_id INT NOT NULL,
  series_done INT NOT NULL,
  reps_done INT NOT NULL,
  load DECIMAL(8, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign Keys
  CONSTRAINT fk_records_execution FOREIGN KEY (execution_id) 
    REFERENCES workout_executions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_records_exercise FOREIGN KEY (exercise_id) 
    REFERENCES exercises(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_execution_id (execution_id),
  KEY idx_exercise_id (exercise_id),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único |
| `execution_id` | INT | FK, NOT NULL | Execução que contém |
| `exercise_id` | INT | FK, NOT NULL | Exercício executado |
| `series_done` | INT | NOT NULL | Séries realizadas |
| `reps_done` | INT | NOT NULL | Repetições realizadas |
| `load` | DECIMAL(8,2) | NULL | Carga em kg (ex: 20.50) |
| `notes` | TEXT | NULL | Anotações do aluno |
| `created_at` | TIMESTAMP | DEFAULT NOW | Data de registro |

**Validações:**
- execution_id: Deve existir em `workout_executions`
- exercise_id: Deve existir em `exercises`
- series_done: 1-20
- reps_done: 1-100
- load: 0 - 999.99 kg
- notes: 0-1000 caracteres

**Índices:**
- `idx_execution_id`: Exercícios de uma execução
- `idx_exercise_id`: Histórico de um exercício
- `idx_created_at`: Ordenação cronológica

**Relacionamentos:**
- N:1 com `workout_executions` (FK)
- N:1 com `exercises` (FK)

**Lógica de Negócio:**
- Cada exercício de uma execução gera um record
- Usado para calcular records pessoais
- Auditoria completa de tudo que aluno fez

---

### 3.9 Tabela: `exercise_best_records` (DeNormalizada - Performance)

**Descrição:** Melhor performance do aluno em cada exercício. **DeNormalizada para performance** (atualizada via trigger ou aplicação).

**Estrutura:**

```sql
CREATE TABLE exercise_best_records (
  student_id INT NOT NULL,
  exercise_id INT NOT NULL,
  best_reps INT NOT NULL,
  best_load DECIMAL(8, 2) NOT NULL,
  record_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Composite Primary Key
  PRIMARY KEY (student_id, exercise_id),
  
  -- Foreign Keys
  CONSTRAINT fk_best_records_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_best_records_exercise FOREIGN KEY (exercise_id) 
    REFERENCES exercises(id) ON DELETE CASCADE ON UPDATE CASCADE,
  
  -- Índices
  KEY idx_record_date (record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Colunas Detalhadas:**

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `student_id` | INT | FK, PK | Aluno |
| `exercise_id` | INT | FK, PK | Exercício |
| `best_reps` | INT | NOT NULL | Melhor reps neste exercício |
| `best_load` | DECIMAL(8,2) | NOT NULL | Carga correspondente |
| `record_date` | TIMESTAMP | AUTO UPDATE | Quando alcançou o record |

**Lógica de Cálculo:**
- Prioridade: Maior carga com maior reps
- Se dois records têm mesma carga: Usar o com mais reps
- Se mesmos reps: Usar o com maior carga
- Fórmula: `max(load * reps)` ou similar

**Índices:**
- `PRIMARY KEY (student_id, exercise_id)`: Query rápida
- `idx_record_date`: Range queries por período

**Relacionamentos:**
- N:1 com `students` (FK)
- N:1 com `exercises` (FK)

**Notas:**
- **Tabela DeNormalizada**: Viola 3NF mas melhora performance
- Atualizada automaticamente via **Trigger** ou **Aplicação**
- Leitura rápida para dashboard (sem JOIN com `exercise_records`)
- Escrita controlada (apenas ao novo record)

**Trigger para Atualização (Opcional):**
```sql
CREATE TRIGGER update_best_record 
AFTER INSERT ON exercise_records
FOR EACH ROW
BEGIN
  INSERT INTO exercise_best_records (student_id, exercise_id, best_reps, best_load)
  SELECT 
    we.student_id,
    er.exercise_id,
    er.reps_done,
    er.load
  FROM workout_executions we
  JOIN exercise_records er ON we.id = er.execution_id
  WHERE we.student_id = NEW.execution_id
    AND er.exercise_id = NEW.exercise_id
    AND (er.load * er.reps_done) > (SELECT COALESCE(best_load * best_reps, 0) 
                                     FROM exercise_best_records 
                                     WHERE student_id = we.student_id 
                                       AND exercise_id = er.exercise_id)
  ON DUPLICATE KEY UPDATE 
    best_reps = VALUES(best_reps),
    best_load = VALUES(best_load),
    record_date = CURRENT_TIMESTAMP;
END;
```

---

## 4. Índices Estratégicos

### 4.1 Índices por Tabela

#### `users`
```sql
-- Primary Key (automático)
PRIMARY KEY (id)

-- Unique (login)
UNIQUE KEY uk_email (email)

-- Search & Filter
KEY idx_type (type)
KEY idx_created_at (created_at)
```

**Justificativa:**
- `uk_email`: Login rápido
- `idx_type`: Filtrar personals vs students
- `idx_created_at`: Relatórios de usuários novos

---

#### `personals`
```sql
PRIMARY KEY (id)

-- Unique (vinculação)
UNIQUE KEY uk_code (code)

-- Foreign Key (automático na maioria dos DBs)
KEY idx_user_id (user_id)

-- Search & Filter
KEY idx_created_at (created_at)
```

**Justificativa:**
- `uk_code`: Vinculação de alunos (crítico)
- `idx_user_id`: JOIN com users
- `idx_created_at`: Histórico de personals cadastrados

---

#### `students`
```sql
PRIMARY KEY (id)

KEY idx_user_id (user_id)
KEY idx_created_at (created_at)
```

**Justificativa:**
- `idx_user_id`: JOIN com users
- `idx_created_at`: Histórico de alunos

---

#### `personal_student`
```sql
PRIMARY KEY (personal_id, student_id)

-- Para auditoria
KEY idx_code_used (code_used)

-- Para histórico
KEY idx_linked_at (linked_at)

-- Para queries opcionais
KEY idx_student_id (student_id)
```

**Justificativa:**
- `PRIMARY KEY`: Busca rápida de relação
- `idx_code_used`: Auditoria qual código foi usado
- `idx_linked_at`: Timeline de vinculações
- `idx_student_id`: Listar personals de um aluno (reverse lookup)

---

#### `workouts`
```sql
PRIMARY KEY (id)

-- Foreign Key
KEY idx_personal_id (personal_id)

-- Filter & Search
KEY idx_status (status)
KEY idx_created_at (created_at)

-- Composite (opcional, para query comum)
KEY idx_personal_status (personal_id, status)
```

**Justificativa:**
- `idx_personal_id`: Listar treinos do personal
- `idx_status`: Filtrar ativos/inativos
- `idx_personal_status`: Query "treinos ativos do personal X"

---

#### `exercises`
```sql
PRIMARY KEY (id)

-- Foreign Key
KEY idx_workout_id (workout_id)

-- Ordem
KEY idx_order (order)
```

**Justificativa:**
- `idx_workout_id`: Exercícios de um treino
- `idx_order`: Ordenar na sequência

---

#### `workout_executions`
```sql
PRIMARY KEY (id)

-- Foreign Keys
KEY idx_student_id (student_id)
KEY idx_workout_id (workout_id)

-- Time-based queries
KEY idx_executed_at (executed_at)
KEY idx_created_at (created_at)

-- Composite (opcional)
KEY idx_student_executed (student_id, executed_at DESC)
```

**Justificativa:**
- `idx_student_id`: Histórico do aluno
- `idx_executed_at`: Range queries (últimos 30 dias, etc)
- `idx_student_executed`: Query "últimas execuções do aluno X"

---

#### `exercise_records`
```sql
PRIMARY KEY (id)

-- Foreign Keys
KEY idx_execution_id (execution_id)
KEY idx_exercise_id (exercise_id)

-- Time-based
KEY idx_created_at (created_at)
```

**Justificativa:**
- `idx_execution_id`: Exercícios de uma execução
- `idx_exercise_id`: Histórico de um exercício específico
- `idx_created_at`: Range queries por período

---

#### `exercise_best_records`
```sql
PRIMARY KEY (student_id, exercise_id)

-- Time-based
KEY idx_record_date (record_date)
```

**Justificativa:**
- `PRIMARY KEY`: Busca O(1) do record
- `idx_record_date`: Relatórios por período

---

### 4.2 Resumo de Índices (Contagem)

| Tabela | Índices | Cardinality |
|--------|---------|-------------|
| users | 4 | High (1 por usuário) |
| personals | 4 | Medium (1 por personal) |
| students | 2 | Medium (1 por aluno) |
| personal_student | 4 | Medium (N:M) |
| workouts | 4 | High (múltiplos por personal) |
| exercises | 2 | High (5-10 por treino) |
| workout_executions | 5 | Very High (crescente ao longo do tempo) |
| exercise_records | 3 | Very High (múltiplos por execução) |
| exercise_best_records | 2 | Medium (1 por exercício por aluno) |

**Total de índices: ~30 (incluindo PKs e UKs)**

---

## 5. Constraints e Validações

### 5.1 Foreign Keys (Integridade Referencial)

| FK | Tabela | Coluna | Referencia | Ação |
|----|--------|--------|-----------|------|
| fk_personals_user | personals | user_id | users.id | CASCADE |
| fk_students_user | students | user_id | users.id | CASCADE |
| fk_personal_student_personal | personal_student | personal_id | personals.id | CASCADE |
| fk_personal_student_student | personal_student | student_id | students.id | CASCADE |
| fk_workouts_personal | workouts | personal_id | personals.id | CASCADE |
| fk_exercises_workout | exercises | workout_id | workouts.id | CASCADE |
| fk_executions_student | workout_executions | student_id | students.id | CASCADE |
| fk_executions_workout | workout_executions | workout_id | workouts.id | CASCADE |
| fk_records_execution | exercise_records | execution_id | workout_executions.id | CASCADE |
| fk_records_exercise | exercise_records | exercise_id | exercises.id | CASCADE |
| fk_best_records_student | exercise_best_records | student_id | students.id | CASCADE |
| fk_best_records_exercise | exercise_best_records | exercise_id | exercises.id | CASCADE |

**Ações:**
- **ON DELETE CASCADE**: Deletar pai deleta filhos (apropriado aqui)
- **ON UPDATE CASCADE**: Atualizar PK se necessário

---

### 5.2 Validações por Coluna

#### Texto
- **email**: Validar formato com regex (`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
- **name**: 2-255 caracteres, não vazio
- **password_hash**: Exatamente 60 caracteres (bcrypt)
- **code**: 6-50 caracteres, alfanumérico, único
- **specialty**: 0-255 caracteres, opcional
- Exercício **name**: 1-255 caracteres

#### Numéricos
- **min_series**: 1-20 (séries recomendadas)
- **min_reps**: 1-100 (reps recomendadas)
- **order**: >= 1, único por treino
- **series_done**: 1-20
- **reps_done**: 1-100
- **load**: 0.00 - 999.99 kg
- **height**: 1.00 - 2.50 m
- **weight**: 30.00 - 300.00 kg
- **duration**: 0 - 14400 segundos (4 horas max)

#### Enums
- **type (users)**: 'personal' ou 'student'
- **period (workouts)**: 'week' ou 'month'
- **status (workouts)**: 'active', 'inactive', 'archived'
- **code_used (personal_student)**: Corresponder ao código do personal

---

### 5.3 Constraints Únicos

| Constraint | Tabela | Coluna(s) | Descrição |
|-----------|--------|-----------|-----------|
| uk_email | users | email | Email deve ser único |
| uk_code | personals | code | Código do personal deve ser único |
| uk_user_id | personals | user_id | Um personal por user |
| uk_user_id | students | user_id | Um aluno por user |
| PRIMARY KEY | personal_student | (personal_id, student_id) | Um link por dupla |
| PRIMARY KEY | exercise_best_records | (student_id, exercise_id) | Um record por dupla |

---

## 6. Tipos de Dados Escolhidos

### 6.1 Justificativas

| Tipo | Campo | Razão |
|------|-------|-------|
| INT | IDs, counts | Adequado para até ~2 bilhões |
| VARCHAR(255) | Strings curtas | Email, nome, etc |
| TEXT | Strings longas | Descrições, notas |
| DECIMAL(5,2) | Height | 999.99m é suficiente |
| DECIMAL(6,2) | Weight | 9999.99kg é suficiente |
| DECIMAL(8,2) | Load | 999999.99kg é suficiente |
| TIMESTAMP | Datas | Automático, UTC |
| ENUM | Status, type | Eficiente em espaço |

### 6.2 Charset e Collation

```sql
-- Recomendado para toda tabela
CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
```

**Justificativa:**
- `utf8mb4`: Suporta emojis e caracteres especiais
- `unicode_ci`: Case-insensitive (email = EMAIL)

---

## 7. Queries Importantes

### 7.1 Relatórios e Dashboards

#### Dashboard Personal - Meus Alunos
```sql
SELECT 
  s.id,
  u.name,
  u.email,
  ps.linked_at,
  ps.code_used,
  COUNT(DISTINCT we.id) as workouts_done,
  MAX(we.executed_at) as last_workout,
  COUNT(DISTINCT ebr.exercise_id) as exercises_with_records
FROM personal_student ps
JOIN students s ON ps.student_id = s.id
JOIN users u ON s.user_id = u.id
LEFT JOIN workout_executions we ON s.id = we.student_id
LEFT JOIN exercise_best_records ebr ON s.id = ebr.student_id
WHERE ps.personal_id = ?
GROUP BY s.id, u.name, u.email, ps.linked_at, ps.code_used
ORDER BY MAX(we.executed_at) DESC NULLS LAST;

-- Índices usados: idx_personal_id (personal_student)
-- Tempo esperado: < 100ms (com cache)
```

---

#### Dashboard Aluno - Meus Records
```sql
SELECT 
  e.id,
  e.name as exercise_name,
  ebr.best_reps,
  ebr.best_load,
  ebr.record_date
FROM exercise_best_records ebr
JOIN exercises e ON ebr.exercise_id = e.id
WHERE ebr.student_id = ?
ORDER BY ebr.record_date DESC;

-- Índices usados: PRIMARY KEY (student_id, exercise_id)
-- Tempo esperado: < 10ms
```

---

#### Histórico de Treinos
```sql
SELECT 
  we.id,
  w.name as workout_name,
  we.executed_at,
  we.duration,
  COUNT(DISTINCT er.id) as exercises_done,
  SUM(CASE WHEN er.reps_done >= e.min_reps THEN 1 ELSE 0 END) as exercises_met_goal
FROM workout_executions we
JOIN workouts w ON we.workout_id = w.id
LEFT JOIN exercise_records er ON we.id = er.execution_id
LEFT JOIN exercises e ON er.exercise_id = e.id
WHERE we.student_id = ?
GROUP BY we.id, w.name, we.executed_at, we.duration
ORDER BY we.executed_at DESC
LIMIT 50;

-- Índices usados: idx_student_id (workout_executions)
-- Tempo esperado: < 50ms
```

---

#### Verificar Vinculação
```sql
SELECT 
  p.id,
  u.name,
  u.email,
  ps.code_used,
  ps.linked_at
FROM personals p
JOIN users u ON p.user_id = u.id
LEFT JOIN personal_student ps ON p.id = ps.personal_id AND ps.student_id = ?
WHERE p.code = ?
LIMIT 1;

-- Índices usados: uk_code (personals)
-- Tempo esperado: < 5ms
```

---

#### Atualizar Record Pessoal
```sql
INSERT INTO exercise_best_records (student_id, exercise_id, best_reps, best_load)
SELECT 
  we.student_id,
  er.exercise_id,
  er.reps_done,
  er.load
FROM exercise_records er
JOIN workout_executions we ON er.execution_id = we.id
WHERE er.id = ? AND er.load IS NOT NULL
ON DUPLICATE KEY UPDATE 
  best_reps = VALUES(best_reps),
  best_load = VALUES(best_load),
  record_date = CURRENT_TIMESTAMP;

-- Tempo esperado: < 10ms
```

---

### 7.2 Queries de CRUD Básico

#### CREATE: Novo Usuario
```sql
INSERT INTO users (email, password_hash, name, type)
VALUES (?, ?, ?, 'personal' or 'student');
-- Tempo: < 5ms
```

#### CREATE: Novo Personal
```sql
INSERT INTO personals (user_id, code, specialty)
VALUES (?, ?, ?);
-- Tempo: < 5ms
```

#### CREATE: Vincular Aluno
```sql
INSERT INTO personal_student (personal_id, student_id, code_used)
VALUES (?, ?, ?);
-- Tempo: < 5ms
```

#### READ: Treinos do Personal
```sql
SELECT * FROM workouts 
WHERE personal_id = ? AND status = 'active'
ORDER BY created_at DESC;
-- Tempo: < 10ms (com idx_personal_status)
```

#### UPDATE: Editar Treino
```sql
UPDATE workouts 
SET name = ?, description = ?, updated_at = NOW()
WHERE id = ? AND personal_id = ?;
-- Tempo: < 5ms
```

#### DELETE: Remover Aluno
```sql
DELETE FROM personal_student 
WHERE personal_id = ? AND student_id = ?;
-- Tempo: < 5ms
```

---

## 8. Particionamento (Futuro)

Para tabelas muito grandes (exercício_records), considerar particionamento por **range (data)**:

```sql
-- Futuro (quando `exercise_records` tiver milhões de registros)
ALTER TABLE exercise_records 
PARTITION BY RANGE (YEAR(created_at)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

---

## 9. Backup e Disaster Recovery

### 9.1 Estratégia de Backup

```bash
# Backup diário full
mysqldump --all-databases --single-transaction > backup_$(date +%Y%m%d).sql

# Backup incremental (futuro com binlog)
mysqlbinlog mysql-bin.000001 > incremental_backup.sql
```

### 9.2 Recovery

```bash
# Restaurar
mysql < backup_20261218.sql
```

---

## 10. Monitoramento e Maintenance

### 10.1 Checklist de Maintenance

- **Semanal**: Verificar slow query log
- **Mensal**: ANALYZE TABLE (atualizar estatísticas)
- **Trimestral**: OPTIMIZE TABLE (defrag)
- **Semestral**: Revisar índices (unused indexes)
- **Anual**: Arquivar dados antigos (opcional)

### 10.2 Queries de Monitoramento

#### Índices Não Usados
```sql
SELECT * 
FROM performance_schema.table_io_waits_summary_by_index_usage
WHERE OBJECT_SCHEMA != 'mysql'
  AND COUNT_READ = 0
  AND INDEX_NAME != 'PRIMARY';
```

#### Tabelas Grandes
```sql
SELECT 
  TABLE_SCHEMA,
  TABLE_NAME,
  ROUND(((data_length + index_length) / 1024 / 1024), 2) as size_mb
FROM information_schema.TABLES
ORDER BY data_length + index_length DESC;
```

#### Conexões Ativas
```sql
SHOW PROCESSLIST;
```

---

## 11. Versionamento e Migrações

### 11.1 Versionamento de Schema

Manter arquivo com versão do schema:

```sql
-- v1.0.0 - Initial schema
CREATE TABLE users (...)
CREATE TABLE personals (...)
-- ... resto das tabelas

-- v1.0.1 - Add index
ALTER TABLE workouts ADD KEY idx_personal_status (personal_id, status);

-- v1.1.0 - Add new table
CREATE TABLE notifications (...)
```

### 11.2 Migrações

**Ferramenta sugerida: Flyway ou Liquibase**

Estrutura:
```
database/
├── migrations/
│   ├── V1_0_0__initial_schema.sql
│   ├── V1_0_1__add_indices.sql
│   ├── V1_1_0__add_notifications.sql
│   └── ...
└── seeds/
    └── V1_0_0__initial_data.sql
```

---

## 12. Exemplo de Script de Criação Completo

```sql
-- ============================================
-- Academia Training App - Database Schema v1.0
-- ============================================

CREATE DATABASE IF NOT EXISTS academia_training 
  DEFAULT CHARACTER SET utf8mb4 
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE academia_training;

-- ============ USERS ============
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type ENUM('personal', 'student') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_email (email),
  KEY idx_type (type),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ PERSONALS ============
CREATE TABLE personals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  code VARCHAR(50) NOT NULL UNIQUE,
  specialty VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_personals_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uk_code (code),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ STUDENTS ============
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  height DECIMAL(5, 2),
  weight DECIMAL(6, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) 
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ PERSONAL_STUDENT ============
CREATE TABLE personal_student (
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  code_used VARCHAR(50) NOT NULL,
  linked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (personal_id, student_id),
  CONSTRAINT fk_ps_personal FOREIGN KEY (personal_id) 
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ps_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_code_used (code_used),
  KEY idx_linked_at (linked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ WORKOUTS ============
CREATE TABLE workouts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  period ENUM('week', 'month') NOT NULL,
  description TEXT,
  status ENUM('active', 'inactive', 'archived') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_workouts_personal FOREIGN KEY (personal_id) 
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_personal_id (personal_id),
  KEY idx_status (status),
  KEY idx_created_at (created_at),
  KEY idx_personal_status (personal_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ EXERCISES ============
CREATE TABLE exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workout_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  min_series INT NOT NULL,
  min_reps INT NOT NULL,
  notes TEXT,
  order INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exercises_workout FOREIGN KEY (workout_id) 
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_workout_id (workout_id),
  KEY idx_order (order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ WORKOUT_EXECUTIONS ============
CREATE TABLE workout_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  workout_id INT NOT NULL,
  executed_at TIMESTAMP NOT NULL,
  duration INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_we_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_we_workout FOREIGN KEY (workout_id) 
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_student_id (student_id),
  KEY idx_executed_at (executed_at),
  KEY idx_created_at (created_at),
  KEY idx_student_executed (student_id, executed_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ EXERCISE_RECORDS ============
CREATE TABLE exercise_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  execution_id INT NOT NULL,
  exercise_id INT NOT NULL,
  series_done INT NOT NULL,
  reps_done INT NOT NULL,
  load DECIMAL(8, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_er_execution FOREIGN KEY (execution_id) 
    REFERENCES workout_executions(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_er_exercise FOREIGN KEY (exercise_id) 
    REFERENCES exercises(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_execution_id (execution_id),
  KEY idx_exercise_id (exercise_id),
  KEY idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ EXERCISE_BEST_RECORDS ============
CREATE TABLE exercise_best_records (
  student_id INT NOT NULL,
  exercise_id INT NOT NULL,
  best_reps INT NOT NULL,
  best_load DECIMAL(8, 2) NOT NULL,
  record_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, exercise_id),
  CONSTRAINT fk_ebr_student FOREIGN KEY (student_id) 
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ebr_exercise FOREIGN KEY (exercise_id) 
    REFERENCES exercises(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_record_date (record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ Fim do Schema ============
```

---

## 13. Checklist de Validação

Antes de deploy em produção:

- ✅ Todas as tabelas criadas
- ✅ Foreign keys configuradas
- ✅ Índices criados
- ✅ Charset utf8mb4 em todas as tabelas
- ✅ Collation unicode_ci em strings
- ✅ NOT NULL em campos obrigatórios
- ✅ DEFAULT values apropriados
- ✅ UNIQUE constraints em emails, codes
- ✅ Timestamps com DEFAULT e ON UPDATE
- ✅ Teste de constraints (FK cascade)
- ✅ Teste de índices (EXPLAIN)
- ✅ Backup criado
- ✅ Documentação atualizada

---

**Versão:** 1.0  
**Data:** 2026-12-18  
**Status:** Pronto para Implementação
