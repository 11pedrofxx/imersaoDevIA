const pool = require('../config/database');
const Notification = require('../models/Notification');
const NotificationService = require('./notificationService');
const MailService = require('./mailService');
const templates = require('./emailTemplates');

const DEFAULT_DAYS = 7;

/** Dias sem treinar para disparar o aviso (INACTIVITY_DAYS, mínimo 3). */
function inactivityDays() {
  const value = Number.parseInt(process.env.INACTIVITY_DAYS, 10);
  return Number.isNaN(value) ? DEFAULT_DAYS : Math.max(3, value);
}

class InactivityService {
  /**
   * Alunos vinculados que estão parados: têm um treino ativo atribuído a eles e o último treino
   * finalizado é de `days` dias ou mais. Quem nunca treinou conta a partir do que for mais recente entre
   * o vínculo e a primeira atribuição de treino (um aluno antigo que acabou de receber treino não nasce "parado").
   * Aluno sem treino atribuído não é cobrado: não há o que treinar.
   * Os dias são calculados no SQL para não depender do fuso do Node.
   */
  static async findInactive(days) {
    const [rows] = await pool.query(
      `SELECT ps.personal_id, ps.student_id,
              pu.id AS personal_user_id, pu.name AS personal_name,
              su.id AS student_user_id, su.name AS student_name, su.email AS student_email,
              su.email_notifications,
              TIMESTAMPDIFF(DAY, COALESCE(last.last_at, GREATEST(ps.linked_at, assigned.since)), NOW()) AS days_since
         FROM personal_student ps
         JOIN personals p ON p.id = ps.personal_id
         JOIN users pu ON pu.id = p.user_id
         JOIN students s ON s.id = ps.student_id
         JOIN users su ON su.id = s.user_id
         JOIN (
           SELECT ws.student_id, w.personal_id, MIN(ws.assigned_at) AS since
             FROM workout_students ws JOIN workouts w ON w.id = ws.workout_id
            WHERE w.status = 'active'
            GROUP BY ws.student_id, w.personal_id
         ) assigned ON assigned.student_id = ps.student_id AND assigned.personal_id = ps.personal_id
         LEFT JOIN (
           SELECT e.student_id, w.personal_id, MAX(e.executed_at) AS last_at
             FROM workout_executions e JOIN workouts w ON w.id = e.workout_id
            WHERE e.duration IS NOT NULL
            GROUP BY e.student_id, w.personal_id
         ) last ON last.student_id = ps.student_id AND last.personal_id = ps.personal_id
        WHERE TIMESTAMPDIFF(DAY, COALESCE(last.last_at, GREATEST(ps.linked_at, assigned.since)), NOW()) >= ?
        ORDER BY days_since DESC`,
      [days]
    );

    return rows;
  }

  /**
   * Avisa o personal (no app) e o aluno (no app e por e-mail, se não desligou) sobre quem está parado.
   * Cada destinatário recebe o mesmo aviso no máximo uma vez a cada `days` dias, então rodar várias
   * vezes por dia não repete nada.
   * @returns {Promise<{inactive: number, personalNotified: number, studentsNotified: number}>}
   */
  static async run({ days = inactivityDays() } = {}) {
    const candidates = await InactivityService.findInactive(days);
    let personalNotified = 0;
    let studentsNotified = 0;

    for (const row of candidates) {
      const personalLink = `/alunos/${row.student_id}`;

      if (!(await Notification.existsRecent(row.personal_user_id, 'student_inactive', personalLink, days))) {
        const created = await NotificationService.notify(row.personal_user_id, {
          type: 'student_inactive',
          title: `${row.student_name} está parado`,
          body: `Sem treinar há ${row.days_since} dias.`,
          link: personalLink,
        });
        if (created) personalNotified += 1;
      }

      const studentLink = '/treinos';

      if (!(await Notification.existsRecent(row.student_user_id, 'inactivity_reminder', studentLink, days))) {
        const created = await NotificationService.notify(row.student_user_id, {
          type: 'inactivity_reminder',
          title: 'Que tal voltar a treinar?',
          body: `Faz ${row.days_since} dias que você não registra um treino.`,
          link: studentLink,
        });

        if (created) {
          studentsNotified += 1;

          if (row.email_notifications) {
            MailService.sendSafely({
              to: row.student_email,
              ...templates.inactivityReminder(
                { name: row.student_name },
                row.personal_name,
                row.days_since,
                `${MailService.appUrl()}${studentLink}`
              ),
            });
          }
        }
      }
    }

    return { inactive: candidates.length, personalNotified, studentsNotified };
  }
}

module.exports = InactivityService;
