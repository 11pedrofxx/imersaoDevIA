import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FormModal } from './FormModal';
import { Button } from './Button';
import { StudentPicker } from './StudentPicker';
import { useLinkedStudents } from '../hooks/useLinkedStudents';
import WorkoutService from '../services/workoutService';

/**
 * Atribuir o treino a alunos: o aluno só vê os treinos atribuídos a ele.
 * Os alunos já escolhidos vêm marcados; salvar define a lista final (quem for desmarcado deixa de ver o treino).
 * @param {object} props
 * @param {boolean} props.open
 * @param {{id: number, name: string, status: string}} props.workout
 * @param {function} props.onClose
 * @param {function} props.onSaved - recebe {students, added, removed}
 */
export function AssignStudentsModal({ open, workout, onClose, onSaved }) {
  const { students, isLoading: loadingStudents, error: studentsError } = useLinkedStudents(open);
  const [selected, setSelected] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Ao abrir: marca quem já recebe o treino
  useEffect(() => {
    if (!open) {
      setSelected(null);
      return undefined;
    }

    let cancelled = false;
    setLoadError(null);

    WorkoutService.getById(workout.id)
      .then((details) => {
        if (!cancelled) setSelected(details.students.map((student) => student.id));
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [open, workout.id]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await WorkoutService.assignStudents(workout.id, selected);
      const names = result.students.map((student) => student.name);
      toast.success(
        names.length === 0
          ? 'Treino sem alunos: ninguém o vê agora.'
          : names.length === 1
            ? `Treino atribuído a ${names[0]}.`
            : `Treino atribuído a ${names.length} alunos.`
      );
      onSaved(result);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const ready = selected !== null && !loadingStudents;
  const error = loadError || studentsError;

  return (
    <FormModal open={open} title="Atribuir a alunos" busy={isSaving} onClose={onClose}>
      <div className="modal__form assign-modal">
        <p className="assign-modal__lead">
          Quem for escolhido vê <strong>{workout.name}</strong> e pode treinar com ele.
        </p>

        {error && <div className="alert alert--error">{error}</div>}
        {!ready && !error && <div className="loading">Carregando alunos...</div>}

        {ready && !error && (
          <>
            <StudentPicker students={students} selected={selected} onChange={setSelected} disabled={isSaving} />

            {workout.status !== 'active' && (
              <p className="assign-modal__note">
                Este treino não está ativo: os alunos só o veem quando ele estiver ativo.
              </p>
            )}
            {selected.length === 0 && (
              <p className="assign-modal__note">Sem alunos, ninguém vê este treino. Ele fica como rascunho ou modelo.</p>
            )}
            {selected.length > 1 && (
              <p className="assign-modal__note">
                Mudanças neste treino valem para todos os alunos escolhidos. Para algo individual, duplique o treino.
              </p>
            )}
          </>
        )}

        <div className="modal__actions">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} loading={isSaving} disabled={!ready || Boolean(error)}>
            Salvar
          </Button>
        </div>
      </div>
    </FormModal>
  );
}
