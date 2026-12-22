import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWorkouts } from '../hooks/useWorkouts';
import WorkoutService from '../services/workoutService';
import { AppShell } from '../components/AppShell';
import { WorkoutRow } from '../components/WorkoutRow';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AssignStudentsModal } from '../components/AssignStudentsModal';
import { DuplicateWorkoutModal } from '../components/DuplicateWorkoutModal';
import { STATUS_TABS } from '../constants/workout';
import toast from 'react-hot-toast';

const EMPTY_MESSAGES = {
  active: 'Nenhum treino ativo. Crie o primeiro!',
  inactive: 'Nenhum treino inativo.',
  archived: 'Nenhum treino arquivado.',
};

/**
 * Lista de treinos do personal, com abas por status e busca
 */
export default function DashboardPage() {
  const navigate = useNavigate();
  // Busca todos uma vez: contagens das abas e filtros são feitos no cliente
  const { workouts, isLoading, error, reload } = useWorkouts(null);
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => {
    const result = { active: 0, inactive: 0, archived: 0 };
    workouts.forEach((workout) => {
      result[workout.status] += 1;
    });
    return result;
  }, [workouts]);

  const term = query.trim().toLowerCase();
  const visible = workouts.filter(
    (workout) => workout.status === tab && (!term || workout.name.toLowerCase().includes(term))
  );

  const runAction = async (action) => {
    setBusy(true);

    try {
      await action();
      await reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveToggle = (workout) => {
    const next = workout.status === 'archived' ? 'active' : 'archived';
    return runAction(() => WorkoutService.changeStatus(workout.id, next));
  };

  const [pendingDelete, setPendingDelete] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [duplicating, setDuplicating] = useState(null);

  const handleDelete = (workout) => setPendingDelete(workout);

  const confirmDelete = () => {
    const workout = pendingDelete;
    setPendingDelete(null);
    return runAction(() => WorkoutService.remove(workout.id));
  };

  const search = (
    <label className="search">
      <Icon name="search" size={16} />
      <span className="sr-only">Buscar treinos</span>
      <input
        type="search"
        placeholder="Buscar…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </label>
  );

  return (
    <AppShell eyebrow="Biblioteca do personal" title="Treinos" search={search}>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filtrar por status">
          {STATUS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`chip ${tab === item.value ? 'chip--active' : ''}`}
              aria-pressed={tab === item.value}
              onClick={() => setTab(item.value)}
            >
              {item.label} · {counts[item.value]}
            </button>
          ))}
        </div>

        <Link to="/treinos/novo" className="button button--primary">
          Criar treino
        </Link>
      </div>


      {isLoading && <div className="loading">Carregando treinos...</div>}

      {!isLoading && error && (
        <div className="alert alert--error">
          {error}{' '}
          <Button size="sm" variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!isLoading && !error && visible.length === 0 && (
        <p className="empty-state">{term ? 'Nenhum treino encontrado para a busca.' : EMPTY_MESSAGES[tab]}</p>
      )}

      {!isLoading && !error && visible.length > 0 && (
        <div className="wtable">
          <div className="wtable__scroll">
            <div className="wtable__inner">
              <div className="wtable__head" role="row">
                <span>Treino</span>
                <span>Período</span>
                <span>Exercícios</span>
                <span>Alunos</span>
                <span>Atualizado</span>
                <span />
              </div>

              {visible.map((workout) => (
                <WorkoutRow
                  key={workout.id}
                  workout={workout}
                  onEdit={() => navigate(`/treinos/${workout.id}`)}
                  onAssign={() => setAssigning(workout)}
                  onDuplicate={() => setDuplicating(workout)}
                  onArchiveToggle={() => !busy && handleArchiveToggle(workout)}
                  onDelete={() => !busy && handleDelete(workout)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="info-banner">
        <Icon name="eye-info" size={16} />
        <span>Treinos arquivados ou sem alunos não aparecem para os alunos. O histórico de execuções é mantido.</span>
      </div>
      {assigning && (
        <AssignStudentsModal
          open
          workout={assigning}
          onClose={() => setAssigning(null)}
          onSaved={() => {
            setAssigning(null);
            reload();
          }}
        />
      )}
      {duplicating && (
        <DuplicateWorkoutModal
          open
          workout={duplicating}
          onClose={() => setDuplicating(null)}
          onDuplicated={(copy) => navigate(`/treinos/${copy.id}`)}
        />
      )}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Excluir treino?"
        message={
          pendingDelete
            ? `O treino "${pendingDelete.name}" e todos os seus exercícios serão excluídos. Essa ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir treino"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </AppShell>
  );
}
