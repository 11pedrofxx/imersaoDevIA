import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Input } from './Input';
import { Button } from './Button';
import { StudentPicker } from './StudentPicker';
import { useLinkedStudents } from '../hooks/useLinkedStudents';
import WorkoutService from '../services/workoutService';

const suggestedName = (workout) => `${workout.name.slice(0, 245)} (cópia)`;

/**
 * Duplicar o treino como base para outro aluno: a cópia leva exercícios, dias, séries e cardio.
 * O personal pode já escolher os alunos da cópia; sem ninguém marcado ela nasce invisível para os alunos.
 * @param {object} props
 * @param {boolean} props.open
 * @param {{id: number, name: string}} props.workout - treino de origem
 * @param {function} props.onClose
 * @param {function} props.onDuplicated - recebe o treino criado (com `students`)
 */
export function DuplicateWorkoutModal({ open, workout, onClose, onDuplicated }) {
  const { students, isLoading, error } = useLinkedStudents(open);
  const [name, setName] = useState(suggestedName(workout));
  const [selected, setSelected] = useState([]);
  const [nameError, setNameError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Cada abertura começa do zero, com o nome sugerido
  useEffect(() => {
    if (open) {
      setName(suggestedName(workout));
      setSelected([]);
      setNameError(null);
    }
  }, [open, workout]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setNameError('Nome é obrigatório');
      return;
    }

    setIsSaving(true);
    try {
      const copy = await WorkoutService.duplicate(workout.id, { name: name.trim(), student_ids: selected });
      toast.success(
        selected.length === 0 ? 'Treino duplicado. Escolha os alunos quando quiser.' : 'Treino duplicado e atribuído.'
      );
      onDuplicated(copy);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormModal open={open} title="Duplicar treino" busy={isSaving} onClose={onClose}>
      <form className="modal__form assign-modal" onSubmit={handleSubmit} noValidate>
        <p className="assign-modal__lead">
          A cópia leva os exercícios e os dias de <strong>{workout.name}</strong>. Depois você pode mudar o que quiser,
          sem alterar o original.
        </p>

        <Input
          label="Nome da cópia"
          name="duplicate-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          error={nameError}
          maxLength={255}
          required
        />

        <div className="form-group">
          <span className="form-label">Alunos da cópia (opcional)</span>
          {isLoading && <div className="loading">Carregando alunos...</div>}
          {error && <div className="alert alert--error">{error}</div>}
          {!isLoading && !error && (
            <StudentPicker students={students} selected={selected} onChange={setSelected} disabled={isSaving} />
          )}
          {selected.length === 0 && !isLoading && students.length > 0 && (
            <p className="assign-modal__note">Sem alunos, a cópia fica invisível para todos até você atribuí-la.</p>
          )}
        </div>

        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            Duplicar treino
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
