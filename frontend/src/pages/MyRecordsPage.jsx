import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { RecordService } from '../services/executionService';
import { Link } from 'react-router-dom';
import { StudentShell } from '../components/StudentShell';
import { Icon } from '../components/Icon';
import { RecordCard } from '../components/RecordCard';
import { RecordChart } from '../components/RecordChart';
import { formatDate, formatKg } from '../constants/workout';
import '../styles/execution.css';

const ALL = 'Todos';

/**
 * Meus records (Figma: "Aluno · Meus Records").
 * Destaque com as últimas tentativas do primeiro record da lista, filtro por personal e os demais records.
 */
export default function MyRecordsPage() {
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState(ALL);
  const [highlight, setHighlight] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    RecordService.list()
      .then(setRecords)
      .catch((err) => toast.error(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const personals = useMemo(
    () => [...new Set(records.map((r) => r.personal_name))],
    [records]
  );

  const visible = useMemo(
    () => (filter === ALL ? records : records.filter((r) => r.personal_name === filter)),
    [records, filter]
  );

  // Destaque: primeiro record da lista visível (já vem do mais recente)
  const top = visible[0];

  useEffect(() => {
    setHighlight(null);
    if (!top) return undefined;

    let cancelled = false;
    RecordService.details(top.exercise_id)
      .then((data) => {
        if (!cancelled) setHighlight(data);
      })
      .catch(() => {
        if (!cancelled) setHighlight(null);
      });

    return () => {
      cancelled = true;
    };
  }, [top?.exercise_id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <StudentShell>
      <div className="ss-page rec-page">
        <h1 className="rec-page__title">Meus records</h1>
        <p className="rec-page__lead">Seu melhor desempenho por exercício. O desafio é bater o seu próprio record.</p>
        <Link to="/historico" className="rec-history-link">
          <Icon name="clock" size={16} />
          Ver histórico de treinos
        </Link>
        <Link to="/evolucao" className="rec-history-link">
          <Icon name="chart" size={16} />
          Ver evolução
        </Link>

        {records.length > 0 && (
          <div className="rec-filters" role="group" aria-label="Filtrar por personal">
            {[ALL, ...personals].map((name) => (
              <button
                key={name}
                type="button"
                className={`ss-chip ${filter === name ? 'is-active' : ''}`}
                onClick={() => setFilter(name)}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {isLoading && <p className="vinc-status">Carregando…</p>}

        {!isLoading && records.length === 0 && (
          <p className="empty-state">Você ainda não tem records. Conclua um treino para começar.</p>
        )}

        {top && (
          <Link to={`/records/${top.exercise_id}`} className="rec-highlight" aria-label={`Ver detalhes: ${top.exercise_name}`}>
            <div className="rec-highlight__top">
              <p className="rec-highlight__name">{top.exercise_name}</p>
              <span className="exec-tag exec-tag--gold">Record</span>
            </div>
            <p className="rec-highlight__value">
              {Number(top.best_load).toLocaleString('pt-BR')}
              <span> kg</span>
              <small>× {top.best_reps} reps</small>
            </p>

            {highlight?.attempts.length > 0 && <RecordChart attempts={highlight.attempts} />}

            {highlight?.attempts.length > 0 && (
              <div className="rec-axis">
                <span>{formatDate([...highlight.attempts].reverse()[0].executed_at).slice(0, 5)}</span>
                <span>
                  {formatDate(highlight.attempts[0].executed_at).slice(0, 5)} · {formatKg(highlight.attempts[0].load)}
                </span>
              </div>
            )}
          </Link>
        )}

        {visible.slice(1).map((record) => (
          <RecordCard
            as={Link}
            to={`/records/${record.exercise_id}`}
            key={record.exercise_id}
            exercise={record.exercise_name}
            detail={`${formatDate(record.record_date)} · ${record.personal_name}`}
            load={record.best_load}
            reps={record.best_reps}
          />
        ))}

      </div>
    </StudentShell>
  );
}
