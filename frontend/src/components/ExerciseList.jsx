import { useState } from 'react';
import { ExerciseForm } from './ExerciseForm';
import { Icon } from './Icon';
import { ConfirmDialog } from './ConfirmDialog';
import toast from 'react-hot-toast';

/**
 * Lista de exercícios do treino. Um exercício por vez pode estar em edição.
 * @param {object} props
 * @param {object[]} props.exercises
 * @param {function} props.onUpdate - (exerciseId, payload) => Promise
 * @param {function} props.onDelete - (exerciseId) => Promise
 */
export function ExerciseList({ exercises, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [pendingDelete, setPendingDelete] = useState(null);

  const handleDelete = (exercise) => setPendingDelete(exercise);

  const confirmDelete = async () => {
    const exercise = pendingDelete;
    setPendingDelete(null);
    setDeletingId(exercise.id);

    try {
      await onDelete(exercise.id);
      setEditingId(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (exercises.length === 0) {
    return <p className="empty-state">Nenhum exercício ainda. Adicione pela biblioteca ou em branco.</p>;
  }

  return (
    <div className="ex-list">
      {exercises.map((exercise) =>
        editingId === exercise.id ? (
          <ExerciseForm
            key={exercise.id}
            order={exercise.order}
            initialValues={{
              name: exercise.name,
              min_series: String(exercise.min_series),
              min_reps: String(exercise.min_reps),
              notes: exercise.notes || '',
            }}
            submitLabel="Salvar"
            onCancel={() => setEditingId(null)}
            onDelete={deletingId === exercise.id ? undefined : () => handleDelete(exercise)}
            onSubmit={async (payload) => {
              await onUpdate(exercise.id, payload);
              setEditingId(null);
            }}
          />
        ) : (
          <div key={exercise.id} className="ex-card">
            <span className="order-badge">{exercise.order}</span>

            <div className="ex-card__info">
              <p className="ex-card__name">{exercise.name}</p>
              {exercise.notes && <p className="ex-card__notes">{exercise.notes}</p>}
            </div>

            <span className="tag tag--muted">
              {exercise.min_series} × {exercise.min_reps}
            </span>

            <button
              type="button"
              className="icon-button"
              onClick={() => setEditingId(exercise.id)}
              aria-label={`Editar ${exercise.name}`}
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
        )
      )}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remover exercício?"
        message={pendingDelete ? `O exercício "${pendingDelete.name}" será removido deste treino.` : ''}
        confirmLabel="Remover"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
