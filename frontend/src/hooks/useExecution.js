import { useCallback, useEffect, useRef, useState } from 'react';
import { ExecutionService, RecordService } from '../services/executionService';

/**
 * Estado de uma execução de treino em andamento.
 * - Inicia (ou retoma) a execução no servidor ao montar.
 * - Cada série marcada como feita é gravada na hora (POST /executions/:id/record).
 * - Guarda os records batidos nesta sessão para o resumo final.
 *
 * @param {string|number} workoutId
 * @param {number} [day] - dia do calendário (treino com calendário)
 */
export function useExecution(workoutId, day) {
  const [execution, setExecution] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [bestByExercise, setBestByExercise] = useState({});
  // { [exerciseId]: [{ serie, kg, reps, saved }] }
  const [sets, setSets] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [newRecords, setNewRecords] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Valores consolidados fora do estado de tela: o resumo precisa deles mesmo que o aluno toque em
  // "Finalizar" antes de a tela redesenhar. `pending` guarda as séries ainda sendo gravadas.
  const pendingRef = useRef(new Set());
  const newRecordsRef = useRef({});
  const volumeRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([ExecutionService.start(workoutId, day), RecordService.list()])
      .then(([started, records]) => {
        if (cancelled) return;
        setExecution(started.execution);
        setExercises(started.exercises);
        setBestByExercise(Object.fromEntries(records.map((r) => [r.exercise_id, r])));

        // Uma linha por série mínima prescrita; o aluno acrescenta mais se precisar
        const initial = {};
        started.exercises.forEach((exercise) => {
          initial[exercise.id] = Array.from({ length: Math.max(exercise.min_series, 1) }, (_, i) => ({
            serie: i + 1,
            kg: '',
            reps: '',
            saved: false,
          }));
        });
        setSets(initial);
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
  }, [workoutId, day]);

  const updateSet = useCallback((exerciseId, index, changes) => {
    setSets((prev) => ({
      ...prev,
      [exerciseId]: prev[exerciseId].map((set, i) => (i === index ? { ...set, ...changes } : set)),
    }));
  }, []);

  const addSet = useCallback((exerciseId) => {
    setSets((prev) => {
      const current = prev[exerciseId] || [];
      const last = current[current.length - 1];
      return {
        ...prev,
        [exerciseId]: [
          ...current,
          { serie: current.length + 1, kg: last?.kg ?? '', reps: '', saved: false },
        ],
      };
    });
  }, []);

  /**
   * Marca a série como feita: valida, grava no servidor e registra record batido.
   * Lança erro para a tela mostrar a mensagem.
   */
  const completeSet = useCallback(
    async (exerciseId, index) => {
      const set = sets[exerciseId]?.[index];
      if (!set || set.saved) return;

      const reps = Number(set.reps);
      const kg = set.kg === '' ? null : Number(String(set.kg).replace(',', '.'));

      if (!Number.isInteger(reps) || set.reps === '' || reps < 0) {
        throw new Error('Informe as repetições feitas.');
      }
      if (kg !== null && (Number.isNaN(kg) || kg < 0)) {
        throw new Error('Informe uma carga válida.');
      }

      const saving = ExecutionService.recordSet(execution.id, {
        exercise_id: exerciseId,
        series_done: set.serie,
        reps_done: reps,
        load: kg,
      });
      pendingRef.current.add(saving);

      let result;
      try {
        result = await saving;
      } finally {
        pendingRef.current.delete(saving);
      }

      updateSet(exerciseId, index, { saved: true });
      volumeRef.current += (kg ?? 0) * reps;

      if (result.is_new_record) {
        const record = {
          exerciseId,
          load: result.best.current.best_load,
          reps: result.best.current.best_reps,
          previous: result.best.previous,
        };

        newRecordsRef.current = { ...newRecordsRef.current, [exerciseId]: record };
        setBestByExercise((prev) => ({ ...prev, [exerciseId]: result.best.current }));
        setNewRecords((prev) => ({ ...prev, [exerciseId]: record }));
      }

      return result;
    },
    [sets, execution, updateSet]
  );

  /**
   * Finaliza no servidor. Devolve o resumo (tempo, mínimos) para a tela de resumo.
   */
  /**
   * Finaliza no servidor. Antes, espera as séries ainda em gravação (senão a finalização poderia chegar
   * primeiro e a série seria recusada). Devolve o resumo com os records e o volume já consolidados.
   */
  const finish = useCallback(async () => {
    await Promise.allSettled([...pendingRef.current]);

    const summary = await ExecutionService.finish(execution.id);

    return {
      summary,
      newRecords: Object.values(newRecordsRef.current),
      volume: volumeRef.current,
    };
  }, [execution]);

  return {
    execution,
    exercises,
    sets,
    bestByExercise,
    currentIndex,
    setCurrentIndex,
    newRecords: Object.values(newRecords),
    isLoading,
    error,
    updateSet,
    addSet,
    completeSet,
    finish,
  };
}
