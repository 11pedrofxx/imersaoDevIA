import { useCallback, useEffect, useState } from 'react';
import WorkoutService from '../services/workoutService';

/**
 * Carrega um treino com seus exercícios e expõe as ações de edição.
 * Ações atualizam o treino local após sucesso; erros são repassados ao chamador.
 * @param {string|number} id - ID do treino
 */
export function useWorkout(id) {
  const [workout, setWorkout] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWorkout = useCallback(async () => {
    setWorkout(await WorkoutService.getById(id));
  }, [id]);

  // Carregamento inicial: mostra loader até o treino chegar
  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setError(null);

    WorkoutService.getById(id)
      .then((data) => {
        if (!cancelled) setWorkout(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Ações: não ligam o loader, para não desmontar formulários em edição
  const refresh = async (action) => {
    const result = await action();
    await fetchWorkout();
    return result;
  };

  return {
    workout,
    isLoading,
    error,
    reload: fetchWorkout,
    updateWorkout: (data) => refresh(() => WorkoutService.update(id, data)),
    changeStatus: (status) => refresh(() => WorkoutService.changeStatus(id, status)),
    removeWorkout: () => WorkoutService.remove(id),
    addExercise: (data) => refresh(() => WorkoutService.addExercise(id, data)),
    updateExercise: (exerciseId, data) =>
      refresh(() => WorkoutService.updateExercise(exerciseId, data)),
    removeExercise: (exerciseId) =>
      refresh(() => WorkoutService.removeExercise(exerciseId)),
    moveExercise: (exerciseId, direction) =>
      refresh(() => WorkoutService.moveExercise(exerciseId, direction)),
    copyDay: (data) => refresh(() => WorkoutService.copyDay(id, data)),
  };
}
