-- Migration 006: atribuição de treinos a alunos.
-- Até aqui todo aluno vinculado via todos os treinos ativos do personal. A partir daqui o aluno só vê
-- os treinos atribuídos a ele (um treino pode ser de um ou de vários alunos).
-- Para bancos criados antes desta mudança (instalações novas já usam o schema.sql atualizado).
-- Aplicar uma única vez, depois da 005:  mysql -u root -p academia_training < database/migrations/006_atribuicao_treinos.sql

CREATE TABLE IF NOT EXISTS workout_students (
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

-- Quem já via os treinos continua vendo: cada treino existente vai para todos os alunos hoje vinculados ao personal
INSERT IGNORE INTO workout_students (workout_id, student_id)
SELECT w.id, ps.student_id
  FROM workouts w
  JOIN personal_student ps ON ps.personal_id = w.personal_id;
