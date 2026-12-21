import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkout } from '../hooks/useWorkout';
import { WorkoutForm } from '../components/WorkoutForm';
import { ExerciseForm } from '../components/ExerciseForm';
import { ExerciseList } from '../components/ExerciseList';
import { AppHeader } from '../components/AppHeader';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '../components/Card';
import { STATUS_LABELS } from '../components/WorkoutCard';

/**
 * Editar treino: dados gerais, status, exclusão e lista de exercícios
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

  if (isLoading) {
    return (
      <div className="app-page">
        <AppHeader />
        <main className="app-main">
          <div className="loading">Carregando treino...</div>
        </main>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="app-page">
        <AppHeader />
        <main className="app-main app-main--narrow">
          <Link to="/dashboard" className="back-link">
            ← Voltar
          </Link>
          <div className="alert alert--error">{error || 'Treino não encontrado'}</div>
        </main>
      </div>
    );
  }

  const isArchived = workout.status === 'archived';

  // Formulários e lista mostram o próprio erro; só status e exclusão usam o topo da página
  const handleSaveWorkout = async (payload) => {
    setSaved(false);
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

  return (
    <div className="app-page">
      <AppHeader />

      <main className="app-main">
        <Link to="/dashboard" className="back-link">
          ← Voltar
        </Link>

        <div className="page-title-row">
          <h1 className="page-title">{workout.name}</h1>
          <span className={`badge badge--${workout.status}`}>{STATUS_LABELS[workout.status]}</span>
        </div>

        {actionError && <div className="alert alert--error">{actionError}</div>}
        {saved && <div className="alert alert--success">Treino salvo.</div>}

        <div className="edit-layout">
          <Card>
            <CardHeader title="Dados do treino" />
            <CardBody>
              <WorkoutForm
                initialValues={{
                  name: workout.name,
                  period: workout.period,
                  description: workout.description || '',
                }}
                submitLabel="Salvar treino"
                onSubmit={handleSaveWorkout}
              />
            </CardBody>
            <CardFooter>
              <div className="danger-zone">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={statusBusy}
                  loading={statusBusy}
                  onClick={handleToggleArchive}
                >
                  {isArchived ? 'Reativar treino' : 'Arquivar treino'}
                </Button>
                <Button variant="danger" size="sm" onClick={handleDeleteWorkout}>
                  Excluir treino
                </Button>
              </div>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader
              title="Exercícios"
              subtitle={`${workout.exercises.length} ${workout.exercises.length === 1 ? 'exercício' : 'exercícios'}`}
            />
            <CardBody>
              <ExerciseList
                exercises={workout.exercises}
                onUpdate={updateExercise}
                onDelete={removeExercise}
              />

              {showAddExercise ? (
                <div className="exercise-item exercise-item--new">
                  <h3 className="exercise-item__name">Novo exercício</h3>
                  <ExerciseForm
                    initialValues={{
                      name: '',
                      min_series: '3',
                      min_reps: '10',
                      notes: '',
                      order: '',
                    }}
                    submitLabel="Adicionar exercício"
                    onCancel={() => setShowAddExercise(false)}
                    onSubmit={async (payload) => {
                      await addExercise(payload);
                      setShowAddExercise(false);
                    }}
                  />
                </div>
              ) : (
                <Button variant="outline" onClick={() => setShowAddExercise(true)}>
                  + Adicionar exercício
                </Button>
              )}
            </CardBody>
          </Card>
        </div>
      </main>
    </div>
  );
}
