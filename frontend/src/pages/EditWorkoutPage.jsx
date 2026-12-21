import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkout } from '../hooks/useWorkout';
import { AppShell } from '../components/AppShell';
import { WorkoutForm } from '../components/WorkoutForm';
import { ExerciseForm } from '../components/ExerciseForm';
import { CardioForm } from '../components/CardioForm';
import { ExerciseList } from '../components/ExerciseList';
import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useExerciseCatalog } from '../hooks/useExerciseCatalog';
import {
  DEFAULT_CARDIO_MINUTES,
  DEFAULT_CARDIO_MOMENT,
  DEFAULT_EXERCISE_REPS,
  DEFAULT_EXERCISE_SERIES,
} from '../data/exerciseLibrary';
import toast from 'react-hot-toast';

/**
 * Editar treino: informações, exercícios e biblioteca
 */
export default function EditWorkoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    workout,
    isLoading,
    error,
    updateWorkout,
    changeStatus,
    removeWorkout,
    addExercise,
    updateExercise,
    removeExercise,
    moveExercise,
  } = useWorkout(id);
  const catalog = useExerciseCatalog();

  const [showAddExercise, setShowAddExercise] = useState(false);
  const [showAddCardio, setShowAddCardio] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [libraryBusy, setLibraryBusy] = useState(false);

  if (isLoading) {
    return (
      <AppShell eyebrow="Treinos / Editar" title="Carregando...">
        <div className="loading">Carregando treino...</div>
      </AppShell>
    );
  }

  if (error || !workout) {
    return (
      <AppShell eyebrow="Treinos" title="Treino não encontrado">
        <div className="alert alert--error">{error || 'Treino não encontrado'}</div>
        <Link to="/dashboard" className="button button--outline button--sm">
          Voltar para treinos
        </Link>
      </AppShell>
    );
  }

  const isArchived = workout.status === 'archived';

  const handleSaveWorkout = async (payload) => {
    await updateWorkout(payload);
    toast.success('Treino salvo.');
  };

  const handleToggleArchive = async () => {
    setStatusBusy(true);
    try {
      await changeStatus(isArchived ? 'active' : 'archived');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleDeleteWorkout = async () => {
    setDeleting(true);
    try {
      await removeWorkout();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  // Itens do catálogo de cardio entram como cardio (duração padrão); os demais, como musculação (3 × 10)
  const handleLibraryAdd = async (item) => {
    setLibraryBusy(true);
    try {
      await addExercise(
        item.type === 'cardio'
          ? {
              type: 'cardio',
              name: item.name,
              duration_min: DEFAULT_CARDIO_MINUTES,
              cardio_moment: DEFAULT_CARDIO_MOMENT,
            }
          : {
              name: item.name,
              min_series: DEFAULT_EXERCISE_SERIES,
              min_reps: DEFAULT_EXERCISE_REPS,
            }
      );
      toast.success(`${item.name} adicionado.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLibraryBusy(false);
    }
  };

  const cardioCount = workout.exercises.filter((item) => item.type === 'cardio').length;
  const strengthCount = workout.exercises.length - cardioCount;

  return (
    <AppShell
      eyebrow="Treinos / Editar"
      title={workout.name}
      actions={
        <>
          <Link to="/dashboard" className="button button--ghost">
            Cancelar
          </Link>
          <button type="submit" form="workout-form" className="button button--primary">
            Salvar treino
          </button>
        </>
      }
    >

      <div className="editor">
        <section className="panel">
          <h2 className="panel__title">Informações</h2>

          <WorkoutForm
            id="workout-form"
            initialValues={{
              name: workout.name,
              period: workout.period,
              description: workout.description || '',
            }}
            onSubmit={handleSaveWorkout}
          />

          <div className="panel__footer">
            <Button
              size="sm"
              variant="outline"
              disabled={statusBusy}
              loading={statusBusy}
              onClick={handleToggleArchive}
            >
              {isArchived ? 'Reativar treino' : 'Arquivar treino'}
            </Button>
            <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
              Excluir treino
            </Button>
          </div>
        </section>

        <section className="panel">
          <div className="panel__header">
            <h2 className="section-title">
              Exercícios ({strengthCount})
              {cardioCount > 0 && <span className="section-title__extra"> · Cardio ({cardioCount})</span>}
            </h2>
          </div>

          <ExerciseList
            exercises={workout.exercises}
            modalities={catalog.cardioModalities}
            onUpdate={updateExercise}
            onDelete={removeExercise}
            onMove={moveExercise}
          />

          {showAddExercise && (
            <ExerciseForm
              initialValues={{
                name: '',
                min_series: String(DEFAULT_EXERCISE_SERIES),
                min_reps: String(DEFAULT_EXERCISE_REPS),
                notes: '',
              }}
              submitLabel="Adicionar"
              onCancel={() => setShowAddExercise(false)}
              onSubmit={async (payload) => {
                await addExercise(payload);
                setShowAddExercise(false);
              }}
            />
          )}

          {showAddCardio && (
            <CardioForm
              modalities={catalog.cardioModalities}
              initialValues={{
                name: '',
                duration_min: String(DEFAULT_CARDIO_MINUTES),
                distance_km: '',
                intensity: '',
                target_hr: '',
                cardio_moment: DEFAULT_CARDIO_MOMENT,
                notes: '',
              }}
              submitLabel="Adicionar"
              onCancel={() => setShowAddCardio(false)}
              onSubmit={async (payload) => {
                await addExercise({ type: 'cardio', ...payload });
                setShowAddCardio(false);
              }}
            />
          )}

          {!showAddExercise && !showAddCardio && (
            <div className="add-buttons">
              <button type="button" className="add-exercise-btn" onClick={() => setShowAddExercise(true)}>
                + Adicionar exercício em branco
              </button>
              <button type="button" className="add-exercise-btn" onClick={() => setShowAddCardio(true)}>
                + Adicionar cardio
              </button>
            </div>
          )}
        </section>

        <ExerciseLibrary
          items={catalog.items}
          groups={catalog.groups}
          isLoading={catalog.isLoading}
          error={catalog.error}
          onAdd={handleLibraryAdd}
          busy={libraryBusy}
        />
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Excluir treino?"
        message={`O treino "${workout.name}" e todos os seus exercícios serão excluídos. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir treino"
        danger
        busy={deleting}
        onConfirm={handleDeleteWorkout}
        onCancel={() => setConfirmDelete(false)}
      />
    </AppShell>
  );
}
