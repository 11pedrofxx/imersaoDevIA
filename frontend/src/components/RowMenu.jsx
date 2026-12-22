import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

const GAP = 6;
const EDGE = 8;

/**
 * Menu "..." de uma linha de tabela.
 * O popover é renderizado no <body> com posição fixa, ao lado do botão: assim não é cortado
 * pela área de rolagem da tabela e fica sempre por cima do conteúdo.
 * @param {object} props
 * @param {Array<{label, icon?, onSelect, danger?}>} props.items
 * @param {string} props.label - texto acessível do botão
 */
export function RowMenu({ items, label }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const buttonRef = useRef(null);
  const popoverRef = useRef(null);

  // Posiciona o popover colado ao botão; abre para cima quando não há espaço embaixo
  const place = () => {
    const button = buttonRef.current;
    const popover = popoverRef.current;
    if (!button || !popover) return;

    const rect = button.getBoundingClientRect();
    const { height, width } = popover.getBoundingClientRect();
    const fitsBelow = window.innerHeight - rect.bottom >= height + GAP + EDGE;
    const top = fitsBelow ? rect.bottom + GAP : Math.max(EDGE, rect.top - height - GAP);
    const left = Math.min(Math.max(EDGE, rect.right - width), window.innerWidth - width - EDGE);

    setCoords({ top, left });
  };

  // Antes da pintura: mede e posiciona, sem piscar na posição errada
  useLayoutEffect(() => {
    if (open) place();
    else setCoords(null);
  }, [open]);

  // Acompanha o botão se a página ou a tabela rolarem, ou a janela mudar de tamanho
  useEffect(() => {
    if (!open) return undefined;

    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open]);

  // Fecha ao clicar fora e com Esc
  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      const inside =
        buttonRef.current?.contains(event.target) || popoverRef.current?.contains(event.target);
      if (!inside) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="row-menu">
      <button
        ref={buttonRef}
        type="button"
        className="icon-button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="more" size={18} />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className="row-menu__popover"
            role="menu"
            style={{
              top: coords?.top ?? 0,
              left: coords?.left ?? 0,
              visibility: coords ? 'visible' : 'hidden',
            }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={`row-menu__item ${item.danger ? 'row-menu__item--danger' : ''}`}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.icon && <Icon name={item.icon} size={16} />}
                {item.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
