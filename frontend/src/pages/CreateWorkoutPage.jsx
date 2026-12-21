import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import WorkoutService from '../services/workoutService';
import { WorkoutForm } from '../components/WorkoutForm';
import { AppHeader } from '../components/AppHeader';
import { Card, CardBody } from '../components/Card';

/**
 * Criar treino. Após criar, segue para a tela de edição para adicionar exercícios.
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
    <div className="app-page">
      <AppHeader />

      <main className="app-main app-main--narrow">
        <Link to="/dashboard" className="back-link">
          ← Voltar
        </Link>

        <h1 className="page-title">Novo Treino</h1>

        <Card>
          <CardBody>
            {pageError && <div className="alert alert--error">{pageError}</div>}

            <WorkoutForm
              initialValues={{ name: '', period: 'week', description: '' }}
              submitLabel="Criar treino"
              onSubmit={handleCreate}
              onCancel={() => navigate('/dashboard')}
            />
          </CardBody>
        </Card>
      </main>
    </div>
  );
}
