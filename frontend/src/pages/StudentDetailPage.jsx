import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import StudentManagementService from '../services/studentManagementService';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { Textarea } from '../components/Textarea';
import { AssignWorkoutsModal } from '../components/AssignWorkoutsModal';
import { formatDate, PERIOD_LABELS, STATUS_LABELS } from '../constants/workout';
import '../styles/reports.css';
import '../styles/students.css';

const HISTORY_LABELS = {
  linked: 'Entrou pelo seu código',
  imported: 'Importado por arquivo CSV',
  removed_by_personal: 'Removido por você',
  unlinked_by_student: 'Desvinculou-se',
  note_added: 'Anotação criada',
  note_edited: 'Anotação editada',
  note_removed: 'Anotação removida',
};

const dateTime = (value) => new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/**
 * Aluno na visão do personal (proposta UX/UI, fase 2.3): dados, anotações privadas e histórico.
 */
export default function StudentDetailPage() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [notes, setNotes] = useState([]);
  const [history, setHistory] = useState([]);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null); // { id, body }
  const [pendingDelete, setPendingDelete] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);

  const reload = useCallback(async () => {
    const [n, h, w] = await Promise.all([
      StudentManagementService.notes(studentId),
      StudentManagementService.history(studentId),
      StudentManagementService.workouts(studentId),
    ]);
    setNotes(n);
    setHistory(h);
    setWorkouts(w);
  }, [studentId]);

  useEffect(() => {
    let cancelled = false;
    StudentManagementService.detail(studentId)
      .then(async (data) => {
        if (cancelled) return;
        setStudent(data);
        await reload();
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, reload]);

  const run = async (action, success) => {
    setSaving(true);
    try {
      await action();
      await reload();
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const addNote = async (event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    if (await run(() => StudentManagementService.addNote(studentId, draft), 'Anotação salva')) setDraft('');
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editing.body.trim()) return;
    if (await run(() => StudentManagementService.updateNote(studentId, editing.id, editing.body), 'Anotação atualizada')) setEditing(null);
  };

  const confirmDeleteNote = async () => {
    const note = pendingDelete;
    setPendingDelete(null);
    await run(() => StudentManagementService.removeNote(studentId, note.id), 'Anotação removida');
  };

  const removeStudent = async () => {
    setConfirmRemove(false);
    try {
      await StudentManagementService.remove(studentId);
      toast.success('Aluno removido');
      navigate('/alunos', { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (notFound) {
    return (
      <AppShell eyebrow="Gestão" title="Aluno">
        <div className="rep-page">
          <p className="empty-state">Aluno não encontrado entre seus alunos. <Link to="/alunos" className="link">Voltar para alunos</Link></p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell eyebrow="Alunos / Detalhe" title={student?.name ?? 'Aluno'}>
      <div className="rep-page rep-page--personal">
        <Link to="/alunos" className="rep-back">
          <Icon name="chevron-left" size={16} />
          Todos os alunos
        </Link>

        {student && (
          <div className="stu-head">
            <p className="rep-lead">
              {student.email} · vinculado em {formatDate(student.linked_at)}
            </p>
            <div className="stu-actions">
              <Link to={`/relatorios/alunos/${student.student_id}`} className="button button--secondary button--md">Ver evolução</Link>
              <Button variant="danger" onClick={() => setConfirmRemove(true)}>Remover aluno</Button>
            </div>
          </div>
        )}

        {student && (
          <section className="rep-panel" aria-labelledby="stu-workouts">
            <div className="rep-panel__head">
              <h2 id="stu-workouts" className="rep-panel__title">Treinos</h2>
              <Button size="sm" onClick={() => setAssignOpen(true)}>Atribuir treinos</Button>
            </div>

            {workouts.length === 0 ? (
              <p className="empty-state">
                Nenhum treino atribuído: {student.name} ainda não vê nenhum treino. Use "Atribuir treinos" para liberar.
              </p>
            ) : (
              <ul className="stu-workouts">
                {workouts.map((workout) => (
                  <li key={workout.id}>
                    <Link to={`/treinos/${workout.id}`} className="stu-workouts__item">
                      <span className="stu-workouts__name">{workout.name}</span>
                      <span className="stu-workouts__meta">
                        {PERIOD_LABELS[workout.period]}
                        {workout.status !== 'active' ? ` · ${STATUS_LABELS[workout.status]}` : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="rep-panel" aria-labelledby="stu-notes">
          <div className="rep-panel__head">
            <h2 id="stu-notes" className="rep-panel__title">Anotações</h2>
            <small>só você vê</small>
          </div>

          <form className="stu-note-form" onSubmit={addNote}>
            <Textarea
              id="new-note"
              label={<span className="visually-hidden">Nova anotação</span>}
              placeholder="Ex.: dor no ombro direito, evitar supino pesado"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              rows={3}
            />
            <Button type="submit" loading={saving && !editing} disabled={!draft.trim()}>Salvar anotação</Button>
          </form>

          {notes.length === 0 ? (
            <p className="empty-state">Nenhuma anotação ainda.</p>
          ) : (
            <ul className="stu-notes">
              {notes.map((note) => (
                <li key={note.id} className="stu-note">
                  {editing?.id === note.id ? (
                    <form onSubmit={saveEdit} className="stu-note-form">
                      <Textarea
                        id={`edit-${note.id}`}
                        label={<span className="visually-hidden">Editar anotação</span>}
                        value={editing.body}
                        onChange={(event) => setEditing({ ...editing, body: event.target.value })}
                        autoFocus
                        onFocus={(event) => event.target.setSelectionRange(event.target.value.length, event.target.value.length)}
                        maxLength={2000}
                        rows={3}
                      />
                      <div className="stu-actions">
                        <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Cancelar</Button>
                        <Button type="submit" loading={saving} disabled={!editing.body.trim()}>Salvar</Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="stu-note__body">{note.body}</p>
                      <div className="stu-note__foot">
                        <small>{dateTime(note.created_at)}{note.updated_at !== note.created_at ? ' · editada' : ''}</small>
                        <span>
                          <button type="button" className="imp__link" onClick={() => setEditing({ id: note.id, body: note.body })}>Editar</button>
                          <button type="button" className="imp__link imp__link--danger" onClick={() => setPendingDelete(note)}>Excluir</button>
                        </span>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rep-panel" aria-labelledby="stu-history">
          <h2 id="stu-history" className="rep-panel__title">Histórico de modificações</h2>
          {history.length === 0 ? (
            <p className="empty-state">Sem registros.</p>
          ) : (
            <ol className="stu-history">
              {history.map((item) => (
                <li key={item.id}>
                  <span className="stu-history__dot" aria-hidden="true" />
                  <div>
                    <p>{HISTORY_LABELS[item.type] ?? item.type}</p>
                    {item.detail && item.type.startsWith('note_') && <small className="stu-history__detail">“{item.detail}”</small>}
                    <small>{dateTime(item.created_at)}</small>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {student && (
        <AssignWorkoutsModal
          open={assignOpen}
          student={student}
          onClose={() => setAssignOpen(false)}
          onSaved={async () => {
            await reload();
            setAssignOpen(false);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Excluir anotação?"
        message="Esta anotação será removida. O histórico registra que ela foi excluída."
        confirmLabel="Excluir"
        danger
        onConfirm={confirmDeleteNote}
        onCancel={() => setPendingDelete(null)}
      />
      <ConfirmDialog
        open={confirmRemove}
        title="Remover aluno?"
        message={`${student?.name ?? 'O aluno'} deixa de ser seu aluno e não vê mais seus treinos. O histórico dele com você continua salvo.`}
        confirmLabel="Remover"
        danger
        onConfirm={removeStudent}
        onCancel={() => setConfirmRemove(false)}
      />
    </AppShell>
  );
}
