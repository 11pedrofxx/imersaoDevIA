-- Migration 001: catálogo de exercícios e itens de cardio.
-- Para bancos criados antes desta mudança (instalações novas já usam o schema.sql atualizado).
-- Aplicar uma única vez:  mysql -u root -p academia_training < database/migrations/001_catalogo_e_cardio.sql

ALTER TABLE exercises
  ADD COLUMN type ENUM('strength', 'cardio') NOT NULL DEFAULT 'strength' AFTER name,
  MODIFY COLUMN min_series INT NULL,
  MODIFY COLUMN min_reps INT NULL,
  ADD COLUMN duration_min INT NULL AFTER min_reps,
  ADD COLUMN distance_km DECIMAL(6, 2) NULL AFTER duration_min,
  ADD COLUMN intensity VARCHAR(100) NULL AFTER distance_km,
  ADD COLUMN target_hr INT NULL AFTER intensity,
  ADD COLUMN cardio_moment ENUM('warmup', 'post_workout', 'separate_session') NULL AFTER target_hr,
  ADD CONSTRAINT chk_exercises_type CHECK (
    (type = 'strength' AND min_series IS NOT NULL AND min_reps IS NOT NULL)
    OR (type = 'cardio' AND duration_min IS NOT NULL)
  );

CREATE TABLE IF NOT EXISTS exercise_catalog (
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
