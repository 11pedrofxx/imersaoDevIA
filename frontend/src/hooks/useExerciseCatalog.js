import { useEffect, useMemo, useState } from 'react';
import CatalogService from '../services/catalogService';

/**
 * Carrega a biblioteca de exercícios uma vez e organiza os grupos e subgrupos
 * na ordem em que o backend os envia.
 */
export function useExerciseCatalog() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    CatalogService.list()
      .then((data) => {
        if (!cancelled) setItems(data);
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
  }, []);

  // [{ name: 'Pernas', subgroups: ['Quadríceps', 'Posterior', ...] }, ...]
  const groups = useMemo(() => {
    const byName = new Map();

    items.forEach((item) => {
      if (!byName.has(item.main_group)) byName.set(item.main_group, []);
      const subgroups = byName.get(item.main_group);
      if (item.subgroup && !subgroups.includes(item.subgroup)) subgroups.push(item.subgroup);
    });

    return [...byName.entries()].map(([name, subgroups]) => ({ name, subgroups }));
  }, [items]);

  // Modalidades de cardio, para sugerir no formulário
  const cardioModalities = useMemo(
    () => items.filter((item) => item.type === 'cardio').map((item) => item.name),
    [items]
  );

  return { items, groups, cardioModalities, isLoading, error };
}
