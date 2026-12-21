import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PersonalService from '../services/personalService';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { formatDate } from '../constants/workout';
import { initialsOf } from '../utils/initials';

/**
 * Meus personals (aluno). Desenho de UX/UI sem frame no Figma:
 * lista de cards com desvincular (confirmação em modal) e estado vazio com CTA.
 */
export default function MyPersonalsPage() {
  const [personals, setPersonals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pending, setPending] = useState(null);
  const [isUnlinking, setIsUnlinking] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      setPersonals(await PersonalService.listMyPersonals());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmUnlink = async () => {
    setIsUnlinking(true);
    try {
      await PersonalService.unlink(pending.personal_id);
      toast.success(`Você se desvinculou de ${pending.name}`);
      setPending(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsUnlinking(false);
    }
  };

  return (
    <div className="mp-page">
      <div className="mp-frame">
        <header className="mp-header">
          <p className="mp-eyebrow">Aluno</p>
          <h1 className="mp-title">Meus personals</h1>
          <p className="mp-subtitle">Personals com quem você treina.</p>
        </header>

        {isLoading && <p className="vinc-status">Carregando…</p>}

        {!isLoading && personals.length === 0 && (
          <section className="mp-empty">
            <div className="mp-empty__tile">
              <Icon name="users" size={36} />
            </div>
            <h2 className="mp-empty__title">Nenhum personal ainda</h2>
            <p className="mp-empty__text">Peça o código ao seu personal para começar a treinar.</p>
            <Link to="/codigo-personal" className="button button--primary button--lg button--full-width">
              Inserir código
            </Link>
          </section>
        )}

        {!isLoading &&
          personals.map((personal) => (
            <article className="mp-card" key={personal.personal_id}>
              <div className="mp-card__main">
                <div className="vinc-avatar">{initialsOf(personal.name)}</div>
                <div className="mp-card__info">
                  <p className="mp-card__name">{personal.name}</p>
                  <p className="mp-card__meta">
                    {personal.specialty ? `${personal.specialty} · ` : ''}Personal trainer
                  </p>
                  <p className="mp-card__since">
                    Vinculado em {formatDate(personal.linked_at)} · código {personal.code_used}
                  </p>
                </div>
              </div>
              <div className="mp-card__footer">
                <button
                  type="button"
                  className="mp-unlink"
                  onClick={() => setPending(personal)}
                  disabled={isUnlinking}
                >
                  Desvincular
                </button>
              </div>
            </article>
          ))}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Desvincular de ${pending.name}?` : ''}
        message="Você deixa de ver os treinos deste personal. Seu histórico de execuções é mantido."
        confirmLabel="Desvincular"
        danger
        busy={isUnlinking}
        onConfirm={confirmUnlink}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
