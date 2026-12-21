import { useState } from 'react';
import { ExerciseForm } from './ExerciseForm';
import { Button } from './Button';

/**
 * Lista de exercícios de um treino, com edição e remoção inline
 * @param {object} props
 * @param {object[]} props.exercises
 * @param {function} props.onUpdate - (exerciseId, payload) => Promise
 * @param {function} props.onDelete - (exerciseId) => Promise
 */
export function ExerciseList({ exercises, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [listError, setListError] = useState('');

  const handleDelete = async (exercise) => {
    if (!window.confirm(`Remover o exercício "${exercise.name}"?`)) return;

    setListError('');
    setDeletingId(exercise.id);

    try {
      await onDelete(exercise.id);
    } catch (err) {
      setListError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (exercises.length === 0) {
    return <p className="empty-state">Nenhum exercício ainda. Adicione o primeiro abaixo.</p>;
  }

  return (
    <div className="exercise-list">
      {listError && <div className="alert alert--error">{listError}</div>}

      {exercises.map((exercise) => (
        <div key={exercise.id} className="exercise-item">
          {editingId === exercise.id ? (
            <ExerciseForm
              initialValues={{
                name: exercise.name,
                min_series: String(exercise.min_series),
                min_reps: String(exercise.min_reps),
                notes: exercise.notes || '',
                order: String(exercise.order),
              }}
              submitLabel="Salvar exercício"
              onCancel={() => setEditingId(null)}
              onSubmit={async (payload) => {
                await onUpdate(exercise.id, payload);
                setEditingId(null);
              }}
            />
          ) : (
            <>
              <div className="exercise-item__header">
                <span className="exercise-item__order">{exercise.order}</span>
                <h3 className="exercise-item__name">{exercise.name}</h3>
              </div>

              <p className="exercise-item__meta">
                {exercise.min_series} séries × {exercise.min_reps} repetições
              </p>

              {exercise.notes && <p className="exercise-item__notes">{exercise.notes}</p>}

              <div className="exercise-item__actions">
                <Button size="sm" variant="outline" onClick={() => setEditingId(exercise.id)}>
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={deletingId === exercise.id}
                  disabled={deletingId !== null}
                  onClick={() => handleDelete(exercise)}
                >
                  Remover
                </Button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
