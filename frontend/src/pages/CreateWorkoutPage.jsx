import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import WorkoutService from '../services/workoutService';
import { AppShell } from '../components/AppShell';
import { WorkoutForm } from '../components/WorkoutForm';

/**
 * Criar treino. Depois de criar, segue para a edição para adicionar exercícios
 * (a API cria o treino e os exercícios em chamadas separadas).
 */
export default function CreateWorkoutPage() {
  const navigate = useNavigate();
  const [pageError, setPageError] = useState('');

  const handleCreate = async (payload) => {
    setPageError('');

    try {
      const workout = await WorkoutService.create(payload);
      navigate(`/treinos/${workout.id}`, { replace: true });
    } catch (err) {
      setPageError(err.message);
    }
  };

  return (
    <AppShell
      eyebrow="Treinos / Criar"
      title="Novo treino"
      actions={
        <>
          <Link to="/dashboard" className="button button--ghost">
            Cancelar
          </Link>
          <button type="submit" form="workout-form" className="button button--primary">
            Criar treino
          </button>
        </>
      }
    >
      {pageError && <div className="alert alert--error">{pageError}</div>}

      <div className="editor editor--two">
        <section className="panel">
          <h2 className="panel__title">Informações</h2>
          <WorkoutForm
            id="workout-form"
            initialValues={{ name: '', period: 'week', description: '' }}
            onSubmit={handleCreate}
          />
        </section>

        <section className="panel">
          <h2 className="section-title">Exercícios</h2>
          <p className="empty-state">Crie o treino para começar a adicionar exercícios.</p>
        </section>
      </div>
    </AppShell>
  );
}
