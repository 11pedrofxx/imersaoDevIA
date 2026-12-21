import { useEffect, useId } from 'react';
import { Icon } from './Icon';

/**
 * Modal para formulários, no mesmo padrão visual do ConfirmDialog.
 * Controlado pelo pai: renderiza só quando `open` é true. Esc e clique fora fecham (exceto enquanto `busy`).
 * `wide` abre uma versão larga (ex.: biblioteca de exercícios); `showClose` mostra o botão X no canto.
 */
export function FormModal({ open, title, busy = false, wide = false, showClose = false, onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const handleKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose();
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onMouseDown={() => !busy && onClose()}>
      <div
        className={`modal modal--form ${wide ? 'modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <h2 className="modal__title" id={titleId}>{title}</h2>
          {showClose && (
            <button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label="Fechar">
              <Icon name="x" size={20} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
