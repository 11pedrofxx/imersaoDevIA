import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ExecutionService } from '../services/executionService';
import { StudentShell } from '../components/StudentShell';
import { HistoryList } from '../components/HistoryList';
import { Icon } from '../components/Icon';
import { formatDurationMinutes } from '../constants/workout';
import '../styles/execution.css';

/**
 * Histórico de execuções (proposta UX/UI, fase 1.10 — sem frame no Figma ainda).
 * Mostra os treinos concluídos, do mais recente ao mais antigo, com totais no topo.
 */
export default function HistoryPage() {
  const [executions, setExecutions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    ExecutionService.history()
      .then(setExecutions)
      .catch((err) => toast.error(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const totalSeconds = useMemo(
    () => executions.reduce((acc, e) => acc + Number(e.duration ?? 0), 0),
    [executions]
  );

  return (
    <StudentShell>
      <div className="ss-page hist-page">
        <header className="ss-detail__head">
          <Link to="/records" className="ss-back" aria-label="Voltar para records">
            <Icon name="chevron-left" size={20} />
          </Link>
          <h1 className="ss-detail__title">Histórico</h1>
          <span className="ss-back__spacer" aria-hidden="true" />
        </header>

        <p className="hist-lead">Os treinos que você concluiu, do mais recente ao mais antigo.</p>

        {isLoading && <p className="vinc-status">Carregando…</p>}

        {!isLoading && executions.length === 0 && (
          <section className="hist-empty">
            <div className="hist-empty__tile">
              <Icon name="dumbbell-secondary" size={28} />
            </div>
            <h2 className="hist-empty__title">Nenhum treino concluído</h2>
            <p className="hist-empty__text">Os treinos que você finalizar aparecem aqui.</p>
            <Link to="/treinos" className="button button--primary button--lg button--full-width">
              Ver meus treinos
            </Link>
          </section>
        )}

        {!isLoading && executions.length > 0 && (
          <>
            <div className="hist-stats">
              <div className="hist-stat">
                <p className="hist-stat__value">{executions.length}</p>
                <p className="hist-stat__label">treinos concluídos</p>
              </div>
              <div className="hist-stat">
                <p className="hist-stat__value">{formatDurationMinutes(totalSeconds)}</p>
                <p className="hist-stat__label">tempo total</p>
              </div>
            </div>

            <HistoryList executions={executions} />
          </>
        )}
      </div>
    </StudentShell>
  );
}
