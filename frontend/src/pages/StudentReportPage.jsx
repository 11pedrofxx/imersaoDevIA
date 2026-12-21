import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReportService from '../services/reportService';
import { AppShell } from '../components/AppShell';
import { EvolutionReport } from '../components/EvolutionReport';
import { Icon } from '../components/Icon';
import { daysAgoLabel } from '../utils/time';
import '../styles/reports.css';

const STATUS = {
  on_track: { label: 'Em dia', className: 'rep-pill--ok' },
  attention: { label: 'Atenção', className: 'rep-pill--warn' },
  stalled: { label: 'Parado', className: 'rep-pill--bad' },
};

/**
 * Relatório de um aluno para o personal (proposta UX/UI, fase 2.2): a mesma evolução que o aluno vê,
 * só com os treinos deste personal.
 */
export default function StudentReportPage() {
  const { studentId } = useParams();
  const [info, setInfo] = useState(null);

  const source = useMemo(
    () => ({
      summary: (days) => ReportService.personalStudentSummary(studentId, days),
      exercises: () => ReportService.personalStudentExercises(studentId),
      progress: (exerciseId) => ReportService.personalStudentExerciseProgress(studentId, exerciseId),
    }),
    [studentId]
  );

  return (
    <AppShell eyebrow="Relatórios / Aluno" title={info?.student.name ?? 'Aluno'}>
      <div className="rep-page rep-page--personal">
        <Link to="/relatorios" className="rep-back">
          <Icon name="chevron-left" size={16} />
          Todos os alunos
        </Link>

        {info && (
          <p className="rep-lead">
            <span className={`rep-pill ${STATUS[info.status].className}`}>{STATUS[info.status].label}</span>{' '}
            Último treino {daysAgoLabel(info.days_since_last)}.
          </p>
        )}

        <EvolutionReport source={source} onSummary={setInfo} />
      </div>
    </AppShell>
  );
}
