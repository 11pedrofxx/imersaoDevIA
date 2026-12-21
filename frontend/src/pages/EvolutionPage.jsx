import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import ReportService from '../services/reportService';
import { StudentShell } from '../components/StudentShell';
import { EvolutionReport } from '../components/EvolutionReport';
import { Icon } from '../components/Icon';
import '../styles/reports.css';

/**
 * Evolução do aluno (proposta UX/UI, fase 2.2 — sem frame no Figma ainda):
 * totais do período, treinos por semana, sequência e progressão por exercício.
 */
export default function EvolutionPage() {
  const source = useMemo(
    () => ({
      summary: (days) => ReportService.studentSummary(days),
      exercises: () => ReportService.studentExercises(),
      progress: (id) => ReportService.studentExerciseProgress(id),
    }),
    []
  );

  return (
    <StudentShell>
      <div className="ss-page rep-page">
        <header className="ss-detail__head">
          <Link to="/records" className="ss-back" aria-label="Voltar para records">
            <Icon name="chevron-left" size={20} />
          </Link>
          <h1 className="ss-detail__title">Evolução</h1>
          <span className="ss-back__spacer" aria-hidden="true" />
        </header>

        <p className="rep-lead">Seu progresso nos treinos.</p>

        <EvolutionReport source={source} />
      </div>
    </StudentShell>
  );
}
