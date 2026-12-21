import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PersonalService from '../services/personalService';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { GenerateCodeSheet } from '../components/GenerateCodeSheet';
import { Icon } from '../components/Icon';
import { formatDate } from '../constants/workout';
import { copyText } from '../utils/clipboard';
import '../styles/codes.css';

const studentsLabel = (n) => `${n} ${n === 1 ? 'aluno' : 'alunos'}`;

/**
 * Códigos do personal (Figma: "Web · Personal · Meus Códigos" e "Personal · Meus Códigos").
 * Mostra o código ativo para compartilhar, os anteriores e quantos alunos entraram por cada um.
 */
export default function CodesPage() {
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await PersonalService.getMyCode());
    } catch (err) {
      toast.error(err.message);
      setData({ code: null, history: [], students_total: 0, students_imported: 0 });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = data?.history.find((item) => item.is_active) ?? null;
  const previous = useMemo(() => {
    const list = (data?.history ?? []).filter((item) => !item.is_active);
    const q = query.trim().toLowerCase();
    return q ? list.filter((item) => item.code.toLowerCase().includes(q)) : list;
  }, [data, query]);
  const hasPrevious = (data?.history.length ?? 0) > 1;

  const inviteLink = (code) => `${window.location.origin}/convite/${code}`;

  const copy = async (text, success) => {
    if (await copyText(text)) toast.success(success);
    else toast.error('Não foi possível copiar. Copie manualmente.');
  };

  const handleShare = async () => {
    const url = inviteLink(data.code);
    const text = `Entre no Academia Training com o meu código: ${data.code}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Convite para o Academia Training', text, url });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    await copy(url, 'Link de convite copiado');
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = await PersonalService.generateCode();
      setConfirmOpen(false);
      await load();
      toast.success(`Novo código gerado: ${result.code}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const search = (
    <label className="search">
      <Icon name="search" size={16} />
      <span className="sr-only">Buscar nos códigos anteriores</span>
      <input type="search" placeholder="Buscar…" value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
  );

  const bars = data
    ? [
        ...data.history.map((item) => ({ key: item.id, label: item.code, count: item.students_count, active: item.is_active })),
        ...(data.students_imported > 0 ? [{ key: 'import', label: 'Importados por CSV', count: data.students_imported, active: false }] : []),
      ]
    : [];

  return (
    <AppShell eyebrow="Vínculo de alunos" title="Seus códigos" search={search}>
      {!data && <p className="vinc-status">Carregando…</p>}

      {data && data.code && (
        <div className="codes">
          <div className="codes__main">
            <p className="codes__lead">Compartilhe o código ativo com novos alunos. Quem já se vinculou continua vinculado.</p>

            <section className="code-card" aria-label="Código ativo">
              <div className="code-card__top">
                <p className="code-card__label">
                  <span className="code-card__label--long">Código ativo · para novos alunos</span>
                  <span className="code-card__label--short">Ativo · novos alunos</span>
                </p>
                <span className="code-tag">{studentsLabel(active?.students_count ?? 0)}</span>
              </div>
              <p className="code-card__code" aria-label={`Código ${data.code.split('').join(' ')}`}>{data.code}</p>
              <div className="code-card__actions">
                <button type="button" className="code-chip" onClick={() => copy(data.code, 'Código copiado')}>
                  <Icon name="copy-light" size={16} />
                  <span className="code-chip__long">Copiar código</span>
                  <span className="code-chip__short">Copiar</span>
                </button>
                <button type="button" className="code-chip code-chip--link" onClick={() => copy(inviteLink(data.code), 'Link de convite copiado')}>
                  <Icon name="link-light" size={16} />
                  Copiar link de convite
                </button>
                <button type="button" className="code-chip code-chip--share" onClick={handleShare}>
                  <Icon name="link-light" size={16} />
                  Compartilhar
                </button>
                {active && <span className="code-card__date">Criado em {formatDate(active.created_at)}</span>}
              </div>
            </section>

            <div className="codes__head">
              <h2 className="codes__title">Códigos anteriores</h2>
              <p className="codes__hint">Continuam valendo para quem já se vinculou</p>
            </div>

            {!hasPrevious && <p className="empty-state">Você ainda não gerou outros códigos.</p>}
            {hasPrevious && previous.length === 0 && <p className="empty-state">Nenhum código encontrado para “{query}”.</p>}

            {previous.length > 0 && (
              <>
                <div className="code-table" role="table" aria-label="Códigos anteriores">
                  <div className="code-table__row code-table__row--head" role="row">
                    <span role="columnheader" className="code-table__code">Código</span>
                    <span role="columnheader" className="code-table__date">Criado em</span>
                    <span role="columnheader" className="code-table__count">Alunos vinculados</span>
                    <span role="columnheader" className="code-table__status">Situação</span>
                    <span role="columnheader" className="code-table__action" aria-label="Ações" />
                  </div>
                  {previous.map((item) => (
                    <div className="code-table__row" role="row" key={item.id}>
                      <span role="cell" className="code-table__code">{item.code}</span>
                      <span role="cell" className="code-table__date">{formatDate(item.created_at)}</span>
                      <span role="cell" className="code-table__count">{studentsLabel(item.students_count)}</span>
                      <span role="cell" className="code-table__status"><span className="code-tag code-tag--neutral">Não aceita novos</span></span>
                      <span role="cell" className="code-table__action">
                        {item.students_count > 0 && <Link to={`/alunos?codigo=${item.code}`} className="code-link">Ver alunos</Link>}
                      </span>
                    </div>
                  ))}
                </div>

                <ul className="code-list">
                  {previous.map((item) => (
                    <li className="code-old" key={item.id}>
                      <div className="code-old__top">
                        <p className="code-old__code">{item.code}</p>
                        <span className="code-tag code-tag--neutral">Não aceita novos</span>
                      </div>
                      <div className="code-old__bottom">
                        <Icon name="users-secondary" size={16} />
                        <p>
                          {item.students_count === 0
                            ? 'Nenhum aluno entrou por este código'
                            : `${studentsLabel(item.students_count)} ${item.students_count === 1 ? 'continua vinculado' : 'continuam vinculados'}`}
                        </p>
                        {item.students_count > 0 && <Link to={`/alunos?codigo=${item.code}`} className="code-link">Ver alunos</Link>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="code-notice">
              <Icon name="refresh-info" size={18} />
              <p>Gerar um novo código não desvincula ninguém. O código anterior só deixa de aceitar novos alunos.</p>
            </div>

            <div className="codes__cta">
              <Button variant="secondary" size="lg" fullWidth onClick={() => setConfirmOpen(true)}>
                Gerar novo código
              </Button>
            </div>
          </div>

          <aside className="codes__side">
            <section className="side-card side-card--generate" aria-labelledby="gen-title">
              <span className="side-card__tile" aria-hidden="true">
                <Icon name="refresh-accent" size={22} />
              </span>
              <h2 className="side-card__title" id="gen-title">Gerar novo código</h2>
              <p className="side-card__text">Use quando o código atual circulou demais. O novo código passa a receber os novos alunos.</p>
              <ul className="side-rules">
                {['Ninguém é desvinculado', 'O código atual deixa de aceitar novos alunos', 'O histórico fica guardado para auditoria'].map((rule) => (
                  <li key={rule}>
                    <Icon name="check" size={16} />
                    {rule}
                  </li>
                ))}
              </ul>
              <Button variant="secondary" size="lg" fullWidth onClick={() => setConfirmOpen(true)}>
                Gerar novo código
              </Button>
            </section>

            <section className="side-card" aria-labelledby="by-code">
              <h2 className="side-card__label" id="by-code">Alunos por código</h2>
              {data.students_total === 0 ? (
                <p className="side-card__text">Quando alguém entrar pelo seu código, aparece aqui.</p>
              ) : (
                bars.map((bar) => (
                  <div className="code-bar" key={bar.key}>
                    <div className="code-bar__label">
                      <span>{bar.label}</span>
                      <span>{bar.count} de {data.students_total}</span>
                    </div>
                    <div className="code-bar__track" role="img" aria-label={`${bar.label}: ${studentsLabel(bar.count)} de ${data.students_total}`}>
                      <span className={`code-bar__fill ${bar.active ? 'is-active' : ''}`} style={{ width: `${(bar.count / data.students_total) * 100}%` }} />
                    </div>
                  </div>
                ))
              )}
            </section>
          </aside>
        </div>
      )}

      <GenerateCodeSheet
        open={confirmOpen}
        activeCode={data?.code}
        studentsTotal={data?.students_total ?? 0}
        busy={generating}
        onConfirm={handleGenerate}
        onCancel={() => setConfirmOpen(false)}
      />
    </AppShell>
  );
}
