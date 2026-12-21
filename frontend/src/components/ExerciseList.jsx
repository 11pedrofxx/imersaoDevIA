import { useState } from 'react';
import { ExerciseForm } from './ExerciseForm';
import { CardioForm } from './CardioForm';
import { Icon } from './Icon';
import { ConfirmDialog } from './ConfirmDialog';
import { CARDIO_MOMENT_LABELS, cardioDetails } from '../constants/workout';
import toast from 'react-hot-toast';
import '../styles/catalog.css';

/**
 * Lista de itens do treino (musculação e cardio), na ordem de execução.
 * Um item por vez pode estar em edição. Cada item pode subir ou descer uma posição.
 * @param {object} props
 * @param {object[]} props.exercises
 * @param {string[]} [props.modalities] - sugestões de modalidade para o formulário de cardio
 * @param {function} props.onUpdate - (exerciseId, payload) => Promise
 * @param {function} props.onDelete - (exerciseId) => Promise
 * @param {function} props.onMove - (exerciseId, 'up' | 'down') => Promise
 * @param {{value: string, label: string}[]} [props.dayOptions] - opções do campo "Dia" (calendário)
 * @param {string} [props.emptyMessage] - texto quando a lista está vazia
 */
export function ExerciseList({ exercises, modalities = [], dayOptions, emptyMessage, onUpdate, onDelete, onMove }) {
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [moving, setMoving] = useState(false);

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

  const handleMove = async (exercise, direction) => {
    setMoving(true);
    try {
      await onMove(exercise.id, direction);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMoving(false);
    }
  };

  if (exercises.length === 0) {
    return (
      <p className="empty-state">{emptyMessage || 'Nenhum exercício ainda. Adicione pela biblioteca ou em branco.'}</p>
    );
  }

  return (
    <div className="ex-list">
      {exercises.map((exercise, index) => {
        const isCardio = exercise.type === 'cardio';

        if (editingId === exercise.id) {
          const common = {
            order: exercise.order,
            submitLabel: 'Salvar',
            dayOptions,
            onCancel: () => setEditingId(null),
            onDelete: deletingId === exercise.id ? undefined : () => handleDelete(exercise),
          };

          return isCardio ? (
            <CardioForm
              key={exercise.id}
              {...common}
              modalities={modalities}
              initialValues={{
                name: exercise.name,
                duration_min: String(exercise.duration_min),
                distance_km: exercise.distance_km === null ? '' : String(exercise.distance_km),
                intensity: exercise.intensity || '',
                target_hr: exercise.target_hr === null ? '' : String(exercise.target_hr),
                cardio_moment: exercise.cardio_moment,
                notes: exercise.notes || '',
                day_index: exercise.day_index === null ? '' : String(exercise.day_index),
              }}
              onSubmit={async (payload) => {
                await onUpdate(exercise.id, payload);
                setEditingId(null);
              }}
            />
          ) : (
            <ExerciseForm
              key={exercise.id}
              {...common}
              initialValues={{
                name: exercise.name,
                min_series: String(exercise.min_series),
                min_reps: String(exercise.min_reps),
                progression_step: exercise.progression_step === null || exercise.progression_step === undefined ? '' : String(exercise.progression_step),
                notes: exercise.notes || '',
                day_index: exercise.day_index === null ? '' : String(exercise.day_index),
              }}
              onSubmit={async (payload) => {
                await onUpdate(exercise.id, payload);
                setEditingId(null);
              }}
            />
          );
        }

        return (
          <div key={exercise.id} className={`ex-card ${isCardio ? 'ex-card--cardio' : ''}`}>
            <span className="order-badge">{exercise.order}</span>

            <div className="ex-card__info">
              <p className="ex-card__name">
                {isCardio && <Icon name="activity-accent" size={16} className="ex-card__cardio-icon" />}
                {exercise.name}
              </p>
              {isCardio && <p className="ex-card__meta">{cardioDetails(exercise).join(' · ')}</p>}
              {exercise.notes && <p className="ex-card__notes">{exercise.notes}</p>}
            </div>

            <span className="tag tag--muted">
              {isCardio
                ? CARDIO_MOMENT_LABELS[exercise.cardio_moment]
                : `${exercise.min_series} × ${exercise.min_reps}`}
            </span>

            <div className="move-buttons">
              <button
                type="button"
                className="icon-button icon-button--small"
                disabled={moving || index === 0}
                onClick={() => handleMove(exercise, 'up')}
                aria-label={`Mover ${exercise.name} para cima`}
              >
                <Icon name="chevron-up" size={16} />
              </button>
              <button
                type="button"
                className="icon-button icon-button--small"
                disabled={moving || index === exercises.length - 1}
                onClick={() => handleMove(exercise, 'down')}
                aria-label={`Mover ${exercise.name} para baixo`}
              >
                <Icon name="chevron-down" size={16} />
              </button>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={() => setEditingId(exercise.id)}
              aria-label={`Editar ${exercise.name}`}
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
        );
      })}
      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete?.type === 'cardio' ? 'Remover cardio?' : 'Remover exercício?'}
        message={pendingDelete ? `"${pendingDelete.name}" será removido deste treino.` : ''}
        confirmLabel="Remover"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
