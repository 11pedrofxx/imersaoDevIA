import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import StudentManagementService from '../services/studentManagementService';
import ReportService from '../services/reportService';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ImportStudentsModal } from '../components/ImportStudentsModal';
import { formatDate } from '../constants/workout';
import { daysAgoLabel } from '../utils/time';
import { initialsOf } from '../utils/initials';
import '../styles/reports.css';
import '../styles/students.css';

const STATUS = {
  on_track: { label: 'Em dia', className: 'rep-pill--ok' },
  attention: { label: 'Atenção', className: 'rep-pill--warn' },
  stalled: { label: 'Parado', className: 'rep-pill--bad' },
};

/**
 * Alunos do personal (proposta UX/UI, fase 2.3 — sem frame no Figma ainda):
 * lista com situação, busca e importação em lote por CSV.
 */
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const codeFilter = (searchParams.get('codigo') ?? '').toUpperCase();
  const [students, setStudents] = useState(null);
  const [query, setQuery] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, overview] = await Promise.all([
        StudentManagementService.listStudents(),
        ReportService.personalOverview(30).catch(() => null),
      ]);
      const byId = new Map((overview?.students ?? []).map((s) => [s.student_id, s]));
      setStudents(list.map((s) => ({ ...s, ...(byId.get(s.student_id) ?? {}), name: s.name })));
    } catch (err) {
      toast.error(err.message);
      setStudents([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!students) return students;
    const q = query.trim().toLowerCase();
    const byCode = codeFilter ? students.filter((s) => s.code_used === codeFilter) : students;
    if (!q) return byCode;
    return byCode.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
  }, [students, query, codeFilter]);

  const search = (
    <label className="search">
      <Icon name="search" size={16} />
      <span className="sr-only">Buscar alunos</span>
      <input type="search" placeholder="Buscar…" value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
  );

  return (
    <AppShell eyebrow="Gestão" title="Alunos" search={search}>
      <div className="rep-page rep-page--personal">
        <div className="stu-head">
          <p className="rep-lead">
            {students === null ? 'Carregando…' : `${students.length} ${students.length === 1 ? 'aluno vinculado' : 'alunos vinculados'}`}
          </p>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar CSV</Button>
        </div>

        {codeFilter && (
          <p className="stu-filter">
            Alunos do código <strong>{codeFilter}</strong>
            <button type="button" className="imp__link" onClick={() => setSearchParams({})}>Mostrar todos</button>
          </p>
        )}

        {students !== null && students.length === 0 && (
          <p className="empty-state">
            Nenhum aluno ainda. Compartilhe seu código com os alunos ou importe uma lista em CSV.{' '}
            <Link to="/codigos" className="link">Ver meu código</Link>
          </p>
        )}

        {filtered && students.length > 0 && filtered.length === 0 && <p className="empty-state">Nenhum aluno encontrado para “{query}”.</p>}

        {filtered && filtered.length > 0 && (
          <section className="rep-panel rep-panel--table" aria-label="Lista de alunos">
            <table className="rep-table">
              <thead>
                <tr>
                  <th scope="col">Aluno</th>
                  <th scope="col">Vinculado em</th>
                  <th scope="col">Último treino</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <tr key={student.student_id} onClick={() => navigate(`/alunos/${student.student_id}`)}>
                    <td data-label="Aluno">
                      <Link to={`/alunos/${student.student_id}`} className="rep-student" onClick={(e) => e.stopPropagation()}>
                        <span className="rep-avatar" aria-hidden="true">{initialsOf(student.name)}</span>
                        <span className="stu-who">
                          {student.name}
                          <small>{student.email}</small>
                        </span>
                      </Link>
                    </td>
                    <td data-label="Vinculado em">{formatDate(student.linked_at)}</td>
                    <td data-label="Último treino">{daysAgoLabel(student.days_since_last ?? null)}</td>
                    <td data-label="Situação">
                      {student.status ? <span className={`rep-pill ${STATUS[student.status].className}`}>{STATUS[student.status].label}</span> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <ImportStudentsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          setImportOpen(false);
          load();
        }}
      />
    </AppShell>
  );
}
