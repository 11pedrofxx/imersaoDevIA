import { useCallback, useEffect, useState } from 'react';
import WorkoutService from '../services/workoutService';

/**
 * Lista os treinos do personal, filtrados por status.
 * @param {string|null} status - 'active' | 'inactive' | 'archived'
 * @returns {{workouts, isLoading, error, reload}}
 */
export function useWorkouts(status = null) {
  const [workouts, setWorkouts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Recarregar não liga o loader: a lista continua na tela até a nova resposta chegar
  const load = useCallback(async () => {
    setError(null);

    try {
      setWorkouts(await WorkoutService.list(status));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [status]);

  // Trocar de aba (mudança de status) mostra o loader, para não exibir a aba anterior
  useEffect(() => {
    setIsLoading(true);
    load();
  }, [load]);

  return { workouts, isLoading, error, reload: load };
}
