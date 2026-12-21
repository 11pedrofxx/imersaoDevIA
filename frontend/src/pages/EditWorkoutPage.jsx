import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkout } from '../hooks/useWorkout';
import { AppShell } from '../components/AppShell';
import { WorkoutForm } from '../components/WorkoutForm';
import { ExerciseForm } from '../components/ExerciseForm';
import { ExerciseList } from '../components/ExerciseList';
import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { Button } from '../components/Button';
import { DEFAULT_EXERCISE_REPS, DEFAULT_EXERCISE_SERIES } from '../data/exerciseLibrary';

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
  } = useWorkout(id);

  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState('');
  const [showAddExercise, setShowAddExercise] = useState(false);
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
    setSaved(false);
    setActionError('');
    await updateWorkout(payload);
    setSaved(true);
  };

  const handleToggleArchive = async () => {
    setActionError('');
    setStatusBusy(true);
    try {
      await changeStatus(isArchived ? 'active' : 'archived');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleDeleteWorkout = async () => {
    if (!window.confirm(`Excluir o treino "${workout.name}" e todos os seus exercícios?`)) return;

    setActionError('');
    try {
      await removeWorkout();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleLibraryAdd = async (name) => {
    setActionError('');
    setLibraryBusy(true);
    try {
      await addExercise({
        name,
        min_series: DEFAULT_EXERCISE_SERIES,
        min_reps: DEFAULT_EXERCISE_REPS,
      });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setLibraryBusy(false);
    }
  };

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
      {actionError && <div className="alert alert--error">{actionError}</div>}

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

          {saved && <p className="form-success">Treino salvo.</p>}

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
            <Button size="sm" variant="danger" onClick={handleDeleteWorkout}>
              Excluir treino
            </Button>
          </div>
        </section>

        <section className="panel">
          <div className="panel__header">
            <h2 className="section-title">Exercícios ({workout.exercises.length})</h2>
          </div>

          <ExerciseList
            exercises={workout.exercises}
            onUpdate={updateExercise}
            onDelete={removeExercise}
          />

          {showAddExercise ? (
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
          ) : (
            <button type="button" className="add-exercise-btn" onClick={() => setShowAddExercise(true)}>
              + Adicionar exercício em branco
            </button>
          )}
        </section>

        <ExerciseLibrary onAdd={handleLibraryAdd} busy={libraryBusy} />
      </div>
    </AppShell>
  );
}
