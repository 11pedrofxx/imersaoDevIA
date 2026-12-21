import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RecordService } from '../services/executionService';
import { RecordChart } from '../components/RecordChart';
import { Icon } from '../components/Icon';
import { formatDate, formatKg } from '../constants/workout';
import '../styles/execution.css';

/**
 * Detalhe do record (proposta UX/UI, fase 1.10 — sem frame no Figma ainda).
 * Recorde atual do exercício, progressão das últimas tentativas e a lista delas.
 * Tela só de leitura.
 */
export default function RecordDetailsPage() {
  const { exerciseId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setError('');
    RecordService.details(exerciseId)
      .then(setData)
      .catch((err) => {
        setError(err.message);
        toast.error(err.message);
      })
      .finally(() => setIsLoading(false));
  }, [exerciseId]);

  const header = (
    <header className="exec-bar">
      <button type="button" className="exec-round" aria-label="Voltar para records" onClick={() => navigate('/records')}>
        <Icon name="chevron-left" size={20} />
      </button>
      <p className="rec-detail__title">Detalhe do record</p>
      <span className="exec-round" aria-hidden="true" />
    </header>
  );

  if (isLoading) {
    return (
      <div className="exec-page">
        {header}
        <p className="vinc-status">Carregando…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="exec-page">
        {header}
        <div className="exec-body">
          <p className="empty-state">{error || 'Record não encontrado.'}</p>
          <Link to="/records" className="button button--primary button--lg button--full-width">
            Voltar para records
          </Link>
        </div>
      </div>
    );
  }

  const { best, attempts, exercise } = data;
  const oldest = attempts[attempts.length - 1];
  const newest = attempts[0];
  const isBest = (a) => Number(a.load) === Number(best.best_load) && Number(a.reps_done) === Number(best.best_reps);
  const bestMarked = attempts.find(isBest);

  return (
    <div className="exec-page">
      {header}

      <div className="exec-body rec-detail">
        <span className="exec-tag exec-tag--gold">Record</span>
        <h1 className="rec-detail__name">{exercise.name}</h1>

        <p className="rec-detail__value">
          {Number(best.best_load).toLocaleString('pt-BR')}
          <span> kg</span>
          <small>× {best.best_reps} reps</small>
        </p>
        <p className="rec-detail__meta">Conquistado em {formatDate(best.record_date)}</p>

        {attempts.length > 0 && (
          <section className="rec-panel" aria-label="Progressão">
            <RecordChart attempts={attempts} />
            <div className="rec-axis">
              <span>{formatDate(oldest.executed_at).slice(0, 5)}</span>
              <span>
                {formatDate(newest.executed_at).slice(0, 5)} · {formatKg(newest.load)}
              </span>
            </div>
          </section>
        )}

        {attempts.length > 0 && (
          <>
            <p className="rec-detail__cap">Últimas tentativas</p>
            <div className="rec-attempts">
              <div className="rec-attempts__row rec-attempts__row--head" aria-hidden="true">
                <span>Data</span>
                <span>Série</span>
                <span>Kg</span>
                <span>Reps</span>
              </div>
              {attempts.map((a) => (
                <div key={a.id} className={`rec-attempts__row ${a === bestMarked ? 'is-best' : ''}`}>
                  <span>{formatDate(a.executed_at).slice(0, 5)}</span>
                  <span>{a.series_done}</span>
                  <span className="rec-attempts__load">{Number(a.load ?? 0).toLocaleString('pt-BR')}</span>
                  <span className="rec-attempts__reps">{a.reps_done}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
