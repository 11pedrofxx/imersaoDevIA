import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReportService from '../services/reportService';
import { AppShell } from '../components/AppShell';
import { BarChart } from '../components/BarChart';
import { PeriodChips } from '../components/PeriodChips';
import { formatDurationMinutes, formatKg } from '../constants/workout';
import { daysAgoLabel, shortWeekLabel } from '../utils/time';
import { initialsOf } from '../utils/initials';
import '../styles/reports.css';

const STATUS = {
  on_track: { label: 'Em dia', className: 'rep-pill--ok' },
  attention: { label: 'Atenção', className: 'rep-pill--warn' },
  stalled: { label: 'Parado', className: 'rep-pill--bad' },
};

/**
 * Relatórios do personal (proposta UX/UI, fase 2.2 — sem frame no Figma ainda):
 * totais do período, frequência semanal de todos os alunos e a situação de cada aluno.
 */
export default function ReportsPage() {
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    ReportService.personalOverview(days)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const hasWorkouts = data?.weeks.some((w) => w.workouts > 0);

  return (
    <AppShell eyebrow="Acompanhamento" title="Relatórios">
      <div className="rep-page rep-page--personal">
        <p className="rep-lead">Acompanhe a frequência e o progresso dos seus alunos.</p>
        <PeriodChips value={days} onChange={setDays} />

        {error && <p className="empty-state">{error}</p>}
        {!data && !error && <p className="vinc-status">Carregando…</p>}

        {data && (
          <>
            <div className="rep-tiles rep-tiles--four">
              <div className="rep-tile">
                <p className="rep-tile__value">
                  {data.students_active}
                  <span className="rep-tile__of"> / {data.students_total}</span>
                </p>
                <p className="rep-tile__label">alunos ativos</p>
              </div>
              <div className="rep-tile">
                <p className="rep-tile__value">{data.workouts}</p>
                <p className="rep-tile__label">{data.workouts === 1 ? 'treino concluído' : 'treinos concluídos'}</p>
              </div>
              <div className="rep-tile">
                <p className="rep-tile__value">{data.workouts > 0 ? formatDurationMinutes(data.avg_seconds) : '—'}</p>
                <p className="rep-tile__label">duração média</p>
              </div>
              <div className="rep-tile">
                <p className="rep-tile__value">{formatKg(data.volume)}</p>
                <p className="rep-tile__label">volume total</p>
              </div>
            </div>

            <section className="rep-panel" aria-labelledby="rep-all-weeks">
              <div className="rep-panel__head">
                <h2 id="rep-all-weeks" className="rep-panel__title">Treinos concluídos por semana</h2>
                <small>todos os alunos · 12 semanas</small>
              </div>
              {hasWorkouts ? (
                <BarChart
                  data={data.weeks.map((w) => ({ label: `Semana de ${shortWeekLabel(w.week_start)}`, value: w.workouts }))}
                  unit="treinos"
                  ariaLabel={`Treinos concluídos por semana pelos alunos nas últimas 12 semanas: ${data.weeks.reduce((a, w) => a + w.workouts, 0)} no total`}
                  firstLabel={shortWeekLabel(data.weeks[0].week_start)}
                />
              ) : (
                <p className="empty-state">Ainda sem treinos concluídos pelos seus alunos nas últimas 12 semanas.</p>
              )}
            </section>

            <section className="rep-panel rep-panel--table" aria-labelledby="rep-students">
              <h2 id="rep-students" className="visually-hidden">Alunos</h2>

              {data.students.length === 0 ? (
                <p className="empty-state">
                  Nenhum aluno vinculado ainda. Compartilhe seu código de personal para eles entrarem.{' '}
                  <Link to="/dashboard" className="link">Ver treinos</Link>
                </p>
              ) : (
                <table className="rep-table">
                  <thead>
                    <tr>
                      <th scope="col">Aluno</th>
                      <th scope="col">Treinos</th>
                      <th scope="col">Último treino</th>
                      <th scope="col">Sequência</th>
                      <th scope="col">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.map((student) => (
                      <tr key={student.student_id} onClick={() => navigate(`/relatorios/alunos/${student.student_id}`)}>
                        <td data-label="Aluno">
                          <Link to={`/relatorios/alunos/${student.student_id}`} className="rep-student" onClick={(e) => e.stopPropagation()}>
                            <span className="rep-avatar" aria-hidden="true">{initialsOf(student.name)}</span>
                            {student.name}
                          </Link>
                        </td>
                        <td data-label="Treinos">{student.workouts}</td>
                        <td data-label="Último treino">{daysAgoLabel(student.days_since_last)}</td>
                        <td data-label="Sequência">{student.streak_weeks > 0 ? `${student.streak_weeks} sem` : '—'}</td>
                        <td data-label="Situação">
                          <span className={`rep-pill ${STATUS[student.status].className}`}>{STATUS[student.status].label}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
