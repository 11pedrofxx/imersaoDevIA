import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { useUnreadCount } from '../hooks/useUnreadCount';
import '../styles/notifications.css';

/**
 * Sino de notificações: leva à lista e mostra quantas não foram lidas.
 * @param {{className?: string}} props
 */
export function NotificationBell({ className = '' }) {
  const count = useUnreadCount();

  return (
    <Link
      to="/notificacoes"
      className={`bell ${className}`.trim()}
      aria-label={count > 0 ? `Notificações, ${count} não ${count === 1 ? 'lida' : 'lidas'}` : 'Notificações'}
    >
      <Icon name="bell" size={20} />
      {count > 0 && (
        <span className="bell__badge" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
