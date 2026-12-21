const pool = require('../config/database');
const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const PersonalStudent = require('../models/PersonalStudent');
const { suggestNext } = require('../utils/progression');
const { NotFoundError } = require('../utils/errors');

class ProgressionService {
  /**
   * Sugestão de meta para cada exercício de musculação do treino, com base no último treino
   * finalizado do aluno em cada exercício. Exercício sem histórico (ou com progressão desligada)
   * vem sem sugestão. `last_sets` alimenta a coluna "Anterior" da execução.
   * @returns {Promise<{exercise_id: number, suggestion: object|null, last_sets: {load: number|null, reps: number}[]}[]>}
   */
  static async forWorkout(studentId, workoutId) {
    const workout = await Workout.findById(workoutId);

    if (!workout || workout.status !== 'active' || !(await PersonalStudent.exists(workout.personal_id, studentId))) {
      throw new NotFoundError('Treino não encontrado');
    }

    const exercises = await Exercise.findByWorkout(workoutId, { type: 'strength' });
    if (exercises.length === 0) return [];

    // Séries do último treino finalizado do aluno em cada exercício
    const [rows] = await pool.query(
      `SELECT r.exercise_id, r.\`load\`, r.reps_done
         FROM exercise_records r
         JOIN (
           SELECT r2.exercise_id, MAX(e2.id) AS execution_id
             FROM exercise_records r2
             JOIN workout_executions e2 ON e2.id = r2.execution_id
            WHERE e2.student_id = ? AND e2.duration IS NOT NULL AND r2.exercise_id IN (?)
            GROUP BY r2.exercise_id
         ) last ON last.execution_id = r.execution_id AND last.exercise_id = r.exercise_id
        ORDER BY r.id ASC`,
      [studentId, exercises.map((e) => e.id)]
    );

    const byExercise = new Map();
    rows.forEach((row) => {
      if (!byExercise.has(row.exercise_id)) byExercise.set(row.exercise_id, []);
      byExercise.get(row.exercise_id).push({ load: row.load === null ? null : Number(row.load), reps: row.reps_done });
    });

    return exercises.map((exercise) => {
      const lastSets = byExercise.get(exercise.id) ?? [];

      return {
        exercise_id: exercise.id,
        last_sets: lastSets,
        suggestion: suggestNext({
          minSeries: exercise.min_series,
          minReps: exercise.min_reps,
          step: exercise.progression_step,
          lastSets,
        }),
      };
    });
  }
}

module.exports = ProgressionService;
