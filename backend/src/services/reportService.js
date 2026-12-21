const Report = require('../models/Report');
const Exercise = require('../models/Exercise');
const Student = require('../models/Student');
const User = require('../models/User');
const PersonalStudent = require('../models/PersonalStudent');
const { NotFoundError } = require('../utils/errors');
const { fillWeeks, streakWeeks, statusFromDays } = require('../utils/reportMath');

const WEEKS = 12; // janela dos gráficos semanais
const STREAK_WINDOW_WEEKS = 104; // até 2 anos de histórico para a sequência
const MAX_SESSIONS = 30; // treinos mostrados na progressão de um exercício

/** Junta treinos/tempo e volume por semana e completa as semanas sem treino com zeros. */
function buildWeeks(workoutRows, volumeRows, currentWeek) {
  const volume = new Map(volumeRows.map((row) => [row.week_start, Number(row.volume)]));
  const merged = new Map(workoutRows.map((row) => [row.week_start, { ...row, volume: volume.get(row.week_start) ?? 0 }]));

  // semanas que só têm volume (não deveria ocorrer, mas não perde dado)
  volumeRows.forEach((row) => {
    if (!merged.has(row.week_start)) merged.set(row.week_start, { week_start: row.week_start, workouts: 0, seconds: 0, volume: Number(row.volume) });
  });

  return fillWeeks([...merged.values()], WEEKS, currentWeek);
}

class ReportService {
  /**
   * Resumo de evolução de um aluno. Com `personalId`, só conta treinos desse personal.
   * @param {number} studentId
   * @param {number} days - período dos totais (7, 30 ou 90)
   * @param {number} [personalId]
   */
  static async studentSummary(studentId, days, personalId) {
    const base = { studentId, personalId };

    const [totals, volume, last, currentWeek, weeklyWorkouts, weeklyVolume, trained, records] = await Promise.all([
      Report.periodTotals({ ...base, days }),
      Report.periodVolume({ ...base, days }),
      Report.lastWorkout(base),
      Report.currentWeekStart(),
      Report.weeklyWorkouts({ ...base, weeks: WEEKS }),
      Report.weeklyVolume({ ...base, weeks: WEEKS }),
      Report.trainedWeeks({ ...base, weeks: STREAK_WINDOW_WEEKS }),
      Report.recordsInPeriod({ ...base, days }),
    ]);

    const workouts = Number(totals.workouts);
    const seconds = Number(totals.seconds);
    const sinceLast = last.days_since;

    return {
      period_days: days,
      workouts,
      seconds,
      avg_seconds: workouts > 0 ? Math.round(seconds / workouts) : 0,
      volume,
      active_days: Number(totals.active_days),
      records: Number(records),
      last_workout_at: last.last_at,
      days_since_last: sinceLast,
      status: statusFromDays(sinceLast),
      streak_weeks: streakWeeks(trained, currentWeek),
      weeks: buildWeeks(weeklyWorkouts, weeklyVolume, currentWeek),
    };
  }

  /** Exercícios com histórico do aluno. */
  static async studentExercises(studentId, personalId) {
    const rows = await Report.exerciseList({ studentId, personalId });

    return rows.map((row) => ({
      exercise_id: row.exercise_id,
      name: row.name,
      workout_name: row.workout_name,
      sessions: Number(row.sessions),
      best_load: row.best_load === null ? null : Number(row.best_load),
      last_at: row.last_at,
    }));
  }

  /**
   * Progressão em um exercício: por treino, a carga máxima, as repetições nessa carga e o volume.
   * @throws {NotFoundError} sem histórico
   */
  static async exerciseProgress(studentId, exerciseId, personalId) {
    const sets = await Report.exerciseSets({ studentId, exerciseId, personalId });

    if (sets.length === 0) {
      throw new NotFoundError('Sem histórico neste exercício');
    }

    const byExecution = new Map();

    sets.forEach((row) => {
      const load = Number(row.load ?? 0);
      const entry = byExecution.get(row.execution_id) || {
        execution_id: row.execution_id,
        date: row.executed_at,
        max_load: 0,
        reps_at_max: 0,
        sets: 0,
        volume: 0,
      };

      entry.sets += 1;
      entry.volume += load * row.reps_done;

      if (load > entry.max_load) {
        entry.max_load = load;
        entry.reps_at_max = row.reps_done;
      } else if (load === entry.max_load) {
        entry.reps_at_max = Math.max(entry.reps_at_max, row.reps_done);
      }

      byExecution.set(row.execution_id, entry);
    });

    const sessions = [...byExecution.values()].slice(-MAX_SESSIONS);
    const exercise = await Exercise.findById(exerciseId);
    const first = sessions[0].max_load;
    const last = sessions[sessions.length - 1].max_load;

    return {
      exercise: { id: exerciseId, name: exercise ? exercise.name : '' },
      sessions,
      first_load: first,
      last_load: last,
      best_load: Math.max(...sessions.map((s) => s.max_load)),
      change: Math.round((last - first) * 100) / 100,
    };
  }

  /**
   * Visão geral do personal: totais do período, frequência semanal e uma linha por aluno vinculado.
   * Quem está mais atrasado vem primeiro.
   */
  static async personalOverview(personalId, days) {
    const [students, totals, lasts, volumes, records, trained, weekly, weeklyVolumeRows, currentWeek] = await Promise.all([
      PersonalStudent.findByPersonal(personalId),
      Report.studentsTotals(personalId, days),
      Report.studentsLastWorkout(personalId),
      Report.studentsVolume(personalId, days),
      Report.studentsRecords(personalId, days),
      Report.studentsTrainedWeeks(personalId, STREAK_WINDOW_WEEKS),
      Report.personalWeekly(personalId, WEEKS),
      Report.personalWeeklyVolume(personalId, WEEKS),
      Report.currentWeekStart(),
    ]);

    const by = (rows, field = 'student_id') => new Map(rows.map((row) => [row[field], row]));
    const totalsBy = by(totals);
    const lastBy = by(lasts);
    const volumeBy = by(volumes);
    const recordsBy = by(records);

    const weeksBy = new Map();
    trained.forEach((row) => {
      if (!weeksBy.has(row.student_id)) weeksBy.set(row.student_id, new Set());
      weeksBy.get(row.student_id).add(row.week_start);
    });

    const rows = students.map((student) => {
      const t = totalsBy.get(student.student_id);
      const last = lastBy.get(student.student_id);
      const lastAt = last?.last_at ?? null;
      const sinceLast = last ? Number(last.days_since) : null;

      return {
        student_id: student.student_id,
        name: student.name,
        workouts: Number(t?.workouts ?? 0),
        seconds: Number(t?.seconds ?? 0),
        volume: Number(volumeBy.get(student.student_id)?.volume ?? 0),
        records: Number(recordsBy.get(student.student_id)?.records ?? 0),
        last_workout_at: lastAt,
        days_since_last: sinceLast,
        status: statusFromDays(sinceLast),
        streak_weeks: streakWeeks(weeksBy.get(student.student_id) ?? new Set(), currentWeek),
      };
    });

    // Mais atrasados primeiro (quem nunca treinou fica no topo); desempate por nome
    rows.sort((a, b) => (b.days_since_last ?? Infinity) - (a.days_since_last ?? Infinity) || a.name.localeCompare(b.name, 'pt-BR'));

    const workouts = rows.reduce((acc, r) => acc + r.workouts, 0);
    const seconds = rows.reduce((acc, r) => acc + r.seconds, 0);

    return {
      period_days: days,
      students_total: rows.length,
      students_active: rows.filter((r) => r.workouts > 0).length,
      workouts,
      seconds,
      avg_seconds: workouts > 0 ? Math.round(seconds / workouts) : 0,
      volume: rows.reduce((acc, r) => acc + r.volume, 0),
      weeks: buildWeeks(weekly, weeklyVolumeRows, currentWeek),
      students: rows,
    };
  }

  /**
   * Garante que o aluno é vinculado ao personal e devolve seus dados básicos.
   * Aluno de outro personal ou inexistente responde 404.
   */
  static async getLinkedStudent(personalId, studentId) {
    if (!(await PersonalStudent.exists(personalId, studentId))) {
      throw new NotFoundError('Aluno não encontrado');
    }

    const student = await Student.findById(studentId);
    const user = await User.findById(student.user_id);

    return { id: studentId, name: user.name, email: user.email };
  }
}

module.exports = ReportService;
