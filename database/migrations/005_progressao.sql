-- Migration 005: progressão automática (aumento de carga configurável por exercício).
-- Para bancos criados antes desta mudança (instalações novas já usam o schema.sql atualizado).
-- Aplicar uma única vez, depois da 004:  mysql -u root -p academia_training < database/migrations/005_progressao.sql

-- NULL = automático (1 kg abaixo de 20 kg, 2,5 kg a partir daí); 0 = sem sugestão; > 0 = kg somados quando o aluno bate a meta
ALTER TABLE exercises
  ADD COLUMN progression_step DECIMAL(5, 2) NULL AFTER min_reps,
  ADD CONSTRAINT chk_exercises_step CHECK (progression_step IS NULL OR progression_step BETWEEN 0 AND 50);
