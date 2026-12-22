const Student = require('../models/Student');
const Personal = require('../models/Personal');
const User = require('../models/User');
const Workout = require('../models/Workout');
const WorkoutStudent = require('../models/WorkoutStudent');
const NotificationService = require('./notificationService');
const MailService = require('./mailService');
const templates = require('./emailTemplates');
const { dayName } = require('../utils/calendar');

/**
 * Eventos que geram aviso no app (e, quando indicado, e-mail).
 * Cada função engole o próprio erro: um aviso que falha nunca derruba a ação do usuário.
 */
class NotificationEvents {
  /** Aluno entrou pelo código do personal → avisa o personal. */
  static async studentLinked(studentId, personalId) {
    try {
      const [student, personal] = await Promise.all([Student.findById(studentId), Personal.findById(personalId)]);
      const studentUser = await User.findById(student.user_id);

      await NotificationService.notify(personal.user_id, {
        type: 'student_linked',
        title: 'Novo aluno vinculado',
        body: `${studentUser.name} entrou pelo seu código. Atribua um treino para começar.`,
        link: `/alunos/${studentId}`,
      });
    } catch (err) {
      console.error('❌ Evento studentLinked:', err.message);
    }
  }

  /** Aluno finalizou um treino → avisa o personal. */
  static async workoutCompleted(studentId, execution, summary) {
    try {
      const [student, workout] = await Promise.all([Student.findById(studentId), Workout.findById(execution.workout_id)]);
      const [studentUser, personal] = await Promise.all([User.findById(student.user_id), Personal.findById(workout.personal_id)]);

      const minutes = Math.round((summary.duration ?? 0) / 60);
      const day = execution.day_index ? ` · ${dayName(workout.period, execution.day_index)}` : '';

      await NotificationService.notify(personal.user_id, {
        type: 'workout_completed',
        title: `${studentUser.name} concluiu um treino`,
        body: `${workout.name}${day} · ${summary.exercises_completed}/${summary.exercises_total} exercícios · ${minutes} min`,
        link: '/dashboard',
      });
    } catch (err) {
      console.error('❌ Evento workoutCompleted:', err.message);
    }
  }

  /**
   * Treino atribuído a alunos ou reativado → avisa esses alunos (no app e, se a pessoa não desligou, por e-mail).
   * @param {{id: number, name: string, personal_id: number}} workout
   * @param {boolean} reactivated
   * @param {number[]} studentIds - alunos que devem receber o aviso
   */
  static async workoutPublished(workout, reactivated, studentIds) {
    try {
      const personal = await Personal.findById(workout.personal_id);
      const personalUser = await User.findById(personal.user_id);
      const students = await WorkoutStudent.findUsers(studentIds);
      const link = `/meus-treinos/${workout.id}`;

      await Promise.all(
        students.map(async (student) => {
          await NotificationService.notify(student.user_id, {
            type: reactivated ? 'workout_reactivated' : 'workout_created',
            title: reactivated ? 'Treino reativado' : `Novo treino de ${personalUser.name}`,
            body: reactivated
              ? `${personalUser.name} reativou o treino ${workout.name}.`
              : `${workout.name} está disponível.`,
            link,
          });

          if (student.email_notifications) {
            // Sem await: o envio por SMTP não pode atrasar a resposta de quem criou o treino
            MailService.sendSafely({
              to: student.email,
              ...templates.newWorkout(student, personalUser.name, workout.name, `${MailService.appUrl()}${link}`, reactivated),
            });
          }
        })
      );
    } catch (err) {
      console.error('❌ Evento workoutPublished:', err.message);
    }
  }
}

module.exports = NotificationEvents;
