-- Migration 002: calendário do treino (exercícios por dia da semana ou do mês).
-- Para bancos criados antes desta mudança (instalações novas já usam o schema.sql atualizado).
-- Aplicar uma única vez, depois da 001:  mysql -u root -p academia_training < database/migrations/002_calendario_treino.sql
-- Treinos e exercícios existentes ficam sem dia (NULL) e continuam valendo como uma sessão única.

ALTER TABLE workouts
  ADD COLUMN reference_month DATE NULL AFTER period;

ALTER TABLE exercises
  ADD COLUMN day_index TINYINT NULL AFTER notes,
  ADD CONSTRAINT chk_exercises_day CHECK (day_index IS NULL OR day_index BETWEEN 1 AND 31),
  ADD KEY idx_workout_day (workout_id, day_index);

ALTER TABLE workout_executions
  ADD COLUMN day_index TINYINT NULL AFTER duration;
