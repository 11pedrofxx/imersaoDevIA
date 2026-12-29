-- ============================================
-- Academia Training App - Database Schema v1.0
-- ============================================

-- As tabelas são criadas no banco selecionado: este script não cria nem escolhe banco.
-- No Docker, o nome vem de MYSQL_DATABASE (DB_NAME no .env.prod). À mão, crie o banco e informe o nome:
--   mysql -u root -p -e "CREATE DATABASE nome CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
--   mysql -u root -p nome < database/schema.sql

-- ============ USERS ============
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type ENUM('personal', 'student') NOT NULL,
  -- 1 = recebe e-mails de aviso (ex.: novo treino); e-mails de conta (boas-vindas, senha) sempre são enviados
  email_notifications TINYINT(1) NOT NULL DEFAULT 1,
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

-- ============ PERSONAL_CODES (histórico de códigos) ============
-- O código ativo fica em personals.code; códigos antigos ficam aqui para auditoria.
CREATE TABLE personal_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_personal_codes_personal FOREIGN KEY (personal_id)
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uk_personal_codes_code (code),
  KEY idx_personal_codes_personal (personal_id)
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
  -- Mês de referência do calendário (treino mensal): sempre o dia 1 do mês; NULL no semanal
  reference_month DATE NULL,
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

-- ============ WORKOUT_STUDENTS ============
-- Atribuição de treinos a alunos: o aluno só vê os treinos atribuídos a ele
CREATE TABLE workout_students (
  workout_id INT NOT NULL,
  student_id INT NOT NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (workout_id, student_id),
  CONSTRAINT fk_ws_workout FOREIGN KEY (workout_id)
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ws_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_ws_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ EXERCISES ============
CREATE TABLE exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workout_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  -- 'strength' = musculação (séries x reps); 'cardio' = item de cardio (name = modalidade)
  type ENUM('strength', 'cardio') NOT NULL DEFAULT 'strength',
  min_series INT NULL,
  min_reps INT NULL,
  -- Progressão: NULL = automático (1 kg abaixo de 20 kg, 2,5 kg a partir daí); 0 = sem sugestão; > 0 = kg somados ao bater a meta
  progression_step DECIMAL(5, 2) NULL,
  -- Campos de cardio
  duration_min INT NULL,
  distance_km DECIMAL(6, 2) NULL,
  intensity VARCHAR(100) NULL,
  target_hr INT NULL,
  cardio_moment ENUM('warmup', 'post_workout', 'separate_session') NULL,
  notes TEXT,
  -- Dia do calendário: 1-7 (segunda a domingo) no treino semanal; 1-31 (dia do mês) no mensal; NULL = sem dia
  day_index TINYINT NULL,
  `order` INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exercises_workout FOREIGN KEY (workout_id)
    REFERENCES workouts(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_exercises_step CHECK (progression_step IS NULL OR progression_step BETWEEN 0 AND 50),
  CONSTRAINT chk_exercises_day CHECK (day_index IS NULL OR day_index BETWEEN 1 AND 31),
  CONSTRAINT chk_exercises_type CHECK (
    (type = 'strength' AND min_series IS NOT NULL AND min_reps IS NOT NULL)
    OR (type = 'cardio' AND duration_min IS NOT NULL)
  ),
  KEY idx_workout_id (workout_id),
  KEY idx_workout_day (workout_id, day_index),
  KEY idx_order (`order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============ EXERCISE_CATALOG (biblioteca de exercícios) ============
-- Populada no boot do backend a partir de backend/src/data/exerciseCatalog.js
CREATE TABLE exercise_catalog (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  main_group VARCHAR(50) NOT NULL,
  subgroup VARCHAR(100) NULL,
  type ENUM('strength', 'cardio') NOT NULL DEFAULT 'strength',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_exercise_catalog_name (name),
  KEY idx_exercise_catalog_group (main_group, subgroup)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ WORKOUT_EXECUTIONS ============
CREATE TABLE workout_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  workout_id INT NOT NULL,
  executed_at TIMESTAMP NOT NULL,
  duration INT,
  -- Dia do calendário que foi executado (mesma regra de exercises.day_index); NULL = treino sem calendário
  day_index TINYINT NULL,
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
  `load` DECIMAL(8, 2),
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


-- ============ NOTIFICATIONS (avisos dentro do app) ============
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  -- student_linked, workout_completed, workout_created, workout_reactivated
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body VARCHAR(500) NULL,
  -- rota do app aberta ao clicar (ex.: /meus-treinos/12)
  link VARCHAR(255) NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_notifications_user (user_id, read_at, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============ PASSWORD_RESET_TOKENS (recuperação de senha) ============
-- Guarda só o hash (SHA-256) do token enviado por e-mail; uso único e validade curta (UTC).
CREATE TABLE password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reset_tokens_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uk_reset_token_hash (token_hash),
  KEY idx_reset_tokens_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============ STUDENT_NOTES / STUDENT_HISTORY (gestão de alunos) ============
-- Anotações privadas do personal sobre o aluno e histórico de modificações do vínculo.
CREATE TABLE student_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  body VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notes_personal FOREIGN KEY (personal_id)
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notes_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_notes_personal_student (personal_id, student_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE student_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  personal_id INT NOT NULL,
  student_id INT NOT NULL,
  -- linked, imported, removed_by_personal, unlinked_by_student, note_added, note_edited, note_removed
  type VARCHAR(40) NOT NULL,
  detail VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_personal FOREIGN KEY (personal_id)
    REFERENCES personals(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_history_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_history_personal_student (personal_id, student_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ SCHEMA_MIGRATIONS ============
-- Migrações já contidas neste schema (ver `npm run migrate`). Ao criar uma migração, acrescente-a aqui.
CREATE TABLE schema_migrations (
  name VARCHAR(255) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO schema_migrations (name) VALUES
  ('001_catalogo_e_cardio.sql'),
  ('002_calendario_treino.sql'),
  ('003_notificacoes_e_recuperacao_senha.sql'),
  ('004_gestao_alunos.sql'),
  ('005_progressao.sql'),
  ('006_atribuicao_treinos.sql');
