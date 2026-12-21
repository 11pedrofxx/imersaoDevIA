import { useCallback, useEffect, useState } from 'react';
import NotificationService from '../services/notificationService';

/** Evento disparado quando as notificações mudam (ex.: marcar como lida) para o sino atualizar na hora. */
export const NOTIFICATIONS_CHANGED = 'notifications:changed';

/**
 * Total de notificações não lidas. Atualiza ao abrir, a cada minuto, ao voltar para a aba
 * e quando alguma tela marca notificações como lidas.
 * @param {number} [intervalMs]
 */
export function useUnreadCount(intervalMs = 60000) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    NotificationService.unreadCount()
      .then(setCount)
      .catch(() => {}); // o sino não deve incomodar se a consulta falhar
  }, []);

  useEffect(() => {
    refresh();

    const timer = setInterval(refresh, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh, intervalMs]);

  return count;
}
