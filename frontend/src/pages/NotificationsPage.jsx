import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import NotificationService from '../services/notificationService';
import UserService from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { NOTIFICATIONS_CHANGED } from '../hooks/useUnreadCount';
import { AppShell } from '../components/AppShell';
import { StudentShell } from '../components/StudentShell';
import { Icon } from '../components/Icon';
import { timeAgo } from '../utils/time';
import '../styles/notifications.css';

// Ícone e cor por tipo de aviso
const TYPE_ICONS = {
  workout_created: { name: 'dumbbell-accent', tone: 'accent' },
  workout_reactivated: { name: 'dumbbell-accent', tone: 'accent' },
  workout_completed: { name: 'trophy-gold', tone: 'gold' },
  student_linked: { name: 'users-accent', tone: 'accent' },
  student_inactive: { name: 'clock-gold', tone: 'gold' },
  inactivity_reminder: { name: 'clock-gold', tone: 'gold' },
};

/**
 * Notificações do usuário (proposta UX/UI, fase 2.1). Serve a personal e aluno, cada um na sua moldura.
 * O aluno também escolhe se quer receber avisos por e-mail.
 */
export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isStudent = user?.type === 'student';
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [emailOn, setEmailOn] = useState(null);
  const [savingEmail, setSavingEmail] = useState(false);

  useEffect(() => {
    NotificationService.list()
      .then((data) => {
        setItems(data.items);
        setUnread(data.unread_count);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!isStudent) return;
    UserService.getProfile()
      .then((profile) => setEmailOn(profile.email_notifications))
      .catch(() => {});
  }, [isStudent]);

  const notifyChange = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));

  const handleOpen = async (item) => {
    if (!item.read) {
      try {
        await NotificationService.markRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        setUnread((prev) => Math.max(0, prev - 1));
        notifyChange();
      } catch (err) {
        toast.error(err.message);
      }
    }

    if (item.link) navigate(item.link);
  };

  const handleMarkAll = async () => {
    try {
      await NotificationService.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
      notifyChange();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleEmail = async () => {
    setSavingEmail(true);
    try {
      const profile = await UserService.updateProfile({ email_notifications: !emailOn });
      setEmailOn(profile.email_notifications);
      toast.success(profile.email_notifications ? 'Avisos por e-mail ligados.' : 'Avisos por e-mail desligados.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingEmail(false);
    }
  };

  const content = (
    <div className="notif-page">
      <div className="notif-head">
        <div>
          {isStudent && <h1 className="notif-title">Notificações</h1>}
          <p className="notif-sub">{unread === 0 ? 'Tudo em dia' : `${unread} ${unread === 1 ? 'não lida' : 'não lidas'}`}</p>
        </div>
        {unread > 0 && (
          <button type="button" className="notif-link" onClick={handleMarkAll}>
            Marcar todas como lidas
          </button>
        )}
      </div>

      {isLoading && <p className="vinc-status">Carregando…</p>}

      {!isLoading && items.length === 0 && (
        <div className="notif-empty">
          <span className="notif-empty__tile">
            <Icon name="bell" size={28} />
          </span>
          <p className="notif-empty__title">Nenhuma notificação ainda</p>
          <p className="notif-empty__text">
            {isStudent
              ? 'Avisos sobre seus treinos aparecem aqui.'
              : 'Avisos sobre seus alunos e treinos concluídos aparecem aqui.'}
          </p>
        </div>
      )}

      <ul className="notif-list">
        {items.map((item) => {
          const icon = TYPE_ICONS[item.type] || { name: 'bell', tone: 'muted' };
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`notif ${item.read ? '' : 'is-unread'}`}
                onClick={() => handleOpen(item)}
              >
                <span className={`notif__icon notif__icon--${icon.tone}`}>
                  <Icon name={icon.name} size={20} />
                </span>
                <span className="notif__text">
                  <span className="notif__title">{item.title}</span>
                  {item.body && <span className="notif__body">{item.body}</span>}
                  <span className="notif__time">{timeAgo(item.created_at)}</span>
                </span>
                {!item.read && <span className="notif__dot" role="img" aria-label="Não lida" />}
              </button>
            </li>
          );
        })}
      </ul>

      {isStudent && emailOn !== null && (
        <div className="notif-switch">
          <div className="notif-switch__text">
            <p className="notif-switch__title" id="email-pref">E-mails de avisos</p>
            <p className="notif-switch__sub">Receber por e-mail quando houver novo treino</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={emailOn}
            aria-labelledby="email-pref"
            className={`switch ${emailOn ? 'is-on' : ''}`}
            onClick={handleToggleEmail}
            disabled={savingEmail}
          >
            <span className="switch__thumb" />
          </button>
        </div>
      )}
    </div>
  );

  if (isStudent) {
    return (
      <StudentShell>
        <div className="ss-page">{content}</div>
      </StudentShell>
    );
  }

  return (
    <AppShell eyebrow="Conta" title="Notificações">
      {content}
    </AppShell>
  );
}
