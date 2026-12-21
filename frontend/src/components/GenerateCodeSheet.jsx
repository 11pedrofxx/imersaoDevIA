import { useEffect, useId } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import '../styles/codes.css';

/**
 * Confirmação de "Gerar novo código" (Figma: "Personal · Gerar Novo Código (confirmação)").
 * Bottom sheet no celular; no desktop abre centralizado, com o mesmo conteúdo.
 */
export function GenerateCodeSheet({ open, activeCode, studentsTotal, busy, onConfirm, onCancel }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const handleKey = (event) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const linked =
    studentsTotal === 0
      ? 'Ainda não há alunos vinculados.'
      : `${studentsTotal === 1 ? 'O aluno já vinculado permanece' : `Os ${studentsTotal} alunos já vinculados permanecem`} vinculado${studentsTotal === 1 ? '' : 's'}.`;

  return (
    <div className="sheet-overlay" onMouseDown={() => !busy && onCancel()}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className="sheet__handle" aria-hidden="true" />
        <span className="sheet__tile" aria-hidden="true">
          <Icon name="refresh-accent" size={28} />
        </span>
        <h2 className="sheet__title" id={titleId}>Gerar novo código?</h2>
        <p className="sheet__text">Um novo código será criado para novos alunos. {linked}</p>

        <div className="sheet__compare">
          <div className="sheet__box">
            <p className="sheet__box-label">Atual</p>
            <p className="sheet__box-main">{activeCode}</p>
            <p className="sheet__box-sub">Deixa de aceitar novos</p>
          </div>
          <div className="sheet__box sheet__box--new">
            <p className="sheet__box-label">Novo</p>
            <p className="sheet__box-main">Gerado ao confirmar</p>
            <p className="sheet__box-sub">Para novos alunos</p>
          </div>
        </div>

        <Button variant="primary" size="lg" fullWidth onClick={onConfirm} loading={busy}>
          Confirmar e gerar
        </Button>
        <Button variant="ghost" size="lg" fullWidth onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}
