import { useEffect, useId } from 'react';

/**
 * Modal para formulários, no mesmo padrão visual do ConfirmDialog.
 * Controlado pelo pai: renderiza só quando `open` é true. Esc e clique fora fecham (exceto enquanto `busy`).
 */
export function FormModal({ open, title, busy = false, onClose, children }) {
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
        className="modal modal--form"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 className="modal__title" id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
