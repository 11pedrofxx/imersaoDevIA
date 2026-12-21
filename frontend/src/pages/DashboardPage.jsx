import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorkouts } from '../hooks/useWorkouts';
import WorkoutService from '../services/workoutService';
import { WorkoutCard } from '../components/WorkoutCard';
import { AppHeader } from '../components/AppHeader';
import { Button } from '../components/Button';

const TABS = [
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
  { value: 'archived', label: 'Arquivados' },
];

const EMPTY_MESSAGES = {
  active: 'Nenhum treino ativo. Crie o primeiro!',
  inactive: 'Nenhum treino inativo.',
  archived: 'Nenhum treino arquivado.',
};

/**
 * Dashboard do personal: lista de treinos por status
 */
export default function DashboardPage() {
  const [tab, setTab] = useState('active');
  const { workouts, isLoading, error, reload } = useWorkouts(tab);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const runAction = async (action) => {
    setActionError('');
    setBusy(true);

    try {
      await action();
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveToggle = (workout) => {
    const next = workout.status === 'archived' ? 'active' : 'archived';
    return runAction(() => WorkoutService.changeStatus(workout.id, next));
  };

  const handleDelete = (workout) => {
    if (!window.confirm(`Excluir o treino "${workout.name}" e todos os seus exercícios?`)) return;
    return runAction(() => WorkoutService.remove(workout.id));
  };

  return (
    <div className="app-page">
      <AppHeader />

      <main className="app-main">
        <div className="page-title-row">
          <h1 className="page-title">Meus Treinos</h1>
          <Link to="/treinos/novo" className="button button--primary button--md">
            + Novo Treino
          </Link>
        </div>

        <nav className="tabs" aria-label="Filtrar por status">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`tab ${tab === item.value ? 'tab--active' : ''}`}
              onClick={() => setTab(item.value)}
              aria-pressed={tab === item.value}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {actionError && <div className="alert alert--error">{actionError}</div>}

        {isLoading && <div className="loading">Carregando treinos...</div>}

        {!isLoading && error && (
          <div className="alert alert--error">
            {error} <Button size="sm" variant="outline" onClick={reload}>Tentar de novo</Button>
          </div>
        )}

        {!isLoading && !error && workouts.length === 0 && (
          <p className="empty-state">{EMPTY_MESSAGES[tab]}</p>
        )}

        {!isLoading && !error && workouts.length > 0 && (
          <div className="workout-grid">
            {workouts.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                busy={busy}
                onArchiveToggle={handleArchiveToggle}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
