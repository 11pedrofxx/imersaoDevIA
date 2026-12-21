-- Migration 004: gestão de alunos (anotações do personal e histórico de modificações).
-- Para bancos criados antes desta mudança (instalações novas já usam o schema.sql atualizado).
-- Aplicar uma única vez, depois da 003:  mysql -u root -p academia_training < database/migrations/004_gestao_alunos.sql

CREATE TABLE IF NOT EXISTS student_notes (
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

CREATE TABLE IF NOT EXISTS student_history (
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
