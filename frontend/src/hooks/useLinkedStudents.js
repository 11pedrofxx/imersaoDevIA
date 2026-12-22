import { useEffect, useState } from 'react';
import StudentManagementService from '../services/studentManagementService';

/**
 * Alunos vinculados ao personal logado (para escolher a quem o treino vale).
 * Só busca enquanto `enabled` for true (ex.: modal aberto), sempre com a lista fresca.
 * @param {boolean} enabled
 * @returns {{students: {student_id: number, name: string, email: string}[], isLoading: boolean, error: string|null}}
 */
export function useLinkedStudents(enabled) {
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    StudentManagementService.listStudents()
      .then((data) => {
        if (!cancelled) setStudents(data);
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
  }, [enabled]);

  return { students, isLoading, error };
}
