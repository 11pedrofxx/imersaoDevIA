import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Button } from './Button';
import StudentManagementService from '../services/studentManagementService';
import WorkoutService from '../services/workoutService';
import { PERIOD_LABELS, STATUS_LABELS } from '../constants/workout';
import '../styles/assign.css';

/**
 * Atribuir treinos a um aluno (a partir da página do aluno): o caminho inverso de "Atribuir a alunos".
 * Os treinos que o aluno já recebe vêm marcados; salvar define a lista final.
 * Treinos arquivados só aparecem se o aluno ainda os recebe.
 * @param {object} props
 * @param {boolean} props.open
 * @param {{student_id: number, name: string}} props.student
 * @param {function} props.onClose
 * @param {function} props.onSaved - recebe {workouts, added, removed}
 */
export function AssignWorkoutsModal({ open, student, onClose, onSaved }) {
  const [workouts, setWorkouts] = useState(null);
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setWorkouts(null);
    setError(null);

    Promise.all([WorkoutService.list(null), StudentManagementService.workouts(student.student_id)])
      .then(([all, current]) => {
        if (cancelled) return;
        const currentIds = current.map((workout) => workout.id);
        setSelected(currentIds);
        setWorkouts(all.filter((workout) => workout.status !== 'archived' || currentIds.includes(workout.id)));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [open, student.student_id]);

  const toggle = (id) => setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await StudentManagementService.assignWorkouts(student.student_id, selected);
      toast.success(
        result.workouts.length === 0
          ? `${student.name} não vê nenhum treino agora.`
          : `${result.workouts.length} ${result.workouts.length === 1 ? 'treino atribuído' : 'treinos atribuídos'} a ${student.name}.`
      );
      onSaved(result);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormModal open={open} title="Atribuir treinos" busy={isSaving} onClose={onClose}>
      <div className="modal__form assign-modal">
        <p className="assign-modal__lead">
          Os treinos escolhidos aparecem para <strong>{student.name}</strong>.
        </p>

        {error && <div className="alert alert--error">{error}</div>}
        {!workouts && !error && <div className="loading">Carregando treinos...</div>}

        {workouts && workouts.length === 0 && (
          <p className="student-picker__empty">
            Você ainda não tem treinos. <Link to="/treinos/novo">Crie o primeiro</Link> e volte aqui.
          </p>
        )}

        {workouts && workouts.length > 0 && (
          <>
            <div className="student-picker__bar">
              <span className="student-picker__count">
                {selected.length === 0
                  ? 'Nenhum treino escolhido'
                  : `${selected.length} ${selected.length === 1 ? 'treino escolhido' : 'treinos escolhidos'}`}
              </span>
            </div>

            <ul className="student-picker__list">
              {workouts.map((workout) => (
                <li key={workout.id}>
                  <label className="student-picker__row">
                    <input
                      type="checkbox"
                      checked={selected.includes(workout.id)}
                      onChange={() => toggle(workout.id)}
                      disabled={isSaving}
                    />
                    <span className="student-picker__text">
                      <span className="student-picker__name">{workout.name}</span>
                      <span className="student-picker__email">
                        {PERIOD_LABELS[workout.period]} · {workout.exercise_count}{' '}
                        {workout.exercise_count === 1 ? 'exercício' : 'exercícios'}
                        {workout.status !== 'active' ? ` · ${STATUS_LABELS[workout.status]}` : ''}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>

            {selected.some((id) => workouts.find((workout) => workout.id === id)?.status !== 'active') && (
              <p className="assign-modal__note">
                Treinos inativos ou arquivados só aparecem para o aluno quando estiverem ativos.
              </p>
            )}
          </>
        )}

        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} loading={isSaving} disabled={!workouts || Boolean(error)}>
            Salvar
          </Button>
        </div>
      </div>
    </FormModal>
  );
}
