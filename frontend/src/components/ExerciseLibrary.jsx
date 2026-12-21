import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { FormModal } from './FormModal';
import '../styles/catalog.css';

const ALL = 'Todos';

// Ícone de cada grupo (arquivos em public/icons/groups, aplicados por máscara para herdar a cor do chip)
const GROUP_ICONS = {
  Todos: 'todos',
  Peito: 'peito',
  Costas: 'costas',
  Ombros: 'ombros',
  Braços: 'bracos',
  Pernas: 'pernas',
  Core: 'core',
  Cardio: 'cardio',
};

/** Distância mínima (px) para um arrasto contar como arrasto e não como clique. */
const DRAG_THRESHOLD = 5;

/**
 * Rolagem horizontal arrastando com o mouse (no toque, o navegador já rola com o dedo).
 * Um arrasto não dispara o clique do chip em que terminou.
 */
function useDragScroll() {
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let startX = 0;
    let startScroll = 0;
    let moved = false;
    let active = false;

    const onMove = (event) => {
      if (!active) return;
      const delta = event.clientX - startX;

      if (!moved && Math.abs(delta) > DRAG_THRESHOLD) {
        moved = true;
        setDragging(true);
      }
      if (moved) el.scrollLeft = startScroll - delta;
    };

    const onUp = () => {
      active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDragging(false);
    };

    const onDown = (event) => {
      // Só mouse e botão principal; toque e caneta usam a rolagem nativa
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      active = true;
      moved = false;
      startX = event.clientX;
      startScroll = el.scrollLeft;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    // Em fase de captura: cancela o clique que o arrasto geraria no chip
    const onClick = (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('click', onClick, true);

    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('click', onClick, true);
      onUp();
    };
  }, []);

  return { ref, dragging };
}

/** Rola o chip escolhido para dentro da área visível do carrossel. */
function useScrollIntoView(ref, active) {
  useEffect(() => {
    const el = ref.current?.querySelector('[aria-pressed="true"]');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    }
  }, [ref, active]);
}

function GroupIcon({ name }) {
  const file = GROUP_ICONS[name];
  if (!file) return null;

  return <span className="group-icon" style={{ '--icon': `url(/icons/groups/${file}.svg)` }} aria-hidden="true" />;
}

/** Linha de chips em carrossel horizontal (arrasta com o mouse, desliza com o dedo). */
function ChipCarousel({ label, options, value, onChange, withIcons = false }) {
  const { ref, dragging } = useDragScroll();
  useScrollIntoView(ref, value);

  return (
    <div className={`chips-scroll ${dragging ? 'is-dragging' : ''}`} role="group" aria-label={label} ref={ref}>
      {options.map((name) => (
        <button
          key={name}
          type="button"
          className={`chip ${value === name ? 'chip--active' : ''}`}
          aria-pressed={value === name}
          onClick={() => onChange(name)}
        >
          {withIcons && <GroupIcon name={name} />}
          {name}
        </button>
      ))}
    </div>
  );
}

/** Busca, carrosséis de grupo e subgrupo e a lista de exercícios. */
function LibraryBody({ filters, items, groups, isLoading, error, onAdd, busy }) {
  const { group, subgroup, query, setGroup, setSubgroup, setQuery } = filters;

  const subgroups = groups.find((g) => g.name === group)?.subgroups ?? [];
  const showSubgroups = subgroups.length > 1;

  const term = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      (group === ALL || item.main_group === group) &&
      (!showSubgroups || subgroup === ALL || item.subgroup === subgroup) &&
      (!term || item.name.toLowerCase().includes(term))
  );

  return (
    <>
      <label className="search search--block">
        <Icon name="search-lib" size={16} />
        <span className="sr-only">Buscar exercício</span>
        <input
          type="search"
          placeholder="Buscar exercício"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <ChipCarousel
        label="Filtrar por grupo muscular"
        options={[ALL, ...groups.map((g) => g.name)]}
        value={group}
        onChange={setGroup}
        withIcons
      />

      {showSubgroups && (
        <ChipCarousel
          label={`Filtrar ${group} por subgrupo`}
          options={[ALL, ...subgroups]}
          value={subgroup}
          onChange={setSubgroup}
        />
      )}

      {isLoading && <p className="library__empty">Carregando biblioteca…</p>}
      {error && <p className="library__empty library__empty--error">{error}</p>}

      <ul className="library__list">
        {visible.map((item) => (
          <li key={item.id ?? item.name} className="library__item">
            <div className="library__text">
              <p className="library__name">
                {item.type === 'cardio' && <Icon name="activity-accent" size={14} className="library__cardio" />}
                {item.name}
              </p>
              <p className="library__group">
                {item.main_group}
                {item.subgroup ? ` · ${item.subgroup}` : ''}
              </p>
            </div>
            <button
              type="button"
              className="plus-tile"
              disabled={busy}
              onClick={() => onAdd(item)}
              aria-label={`Adicionar ${item.name}`}
            >
              <Icon name="plus-lib" size={14} />
            </button>
          </li>
        ))}
        {!isLoading && !error && visible.length === 0 && (
          <li className="library__empty">Nenhum exercício encontrado.</li>
        )}
      </ul>
    </>
  );
}

/**
 * Biblioteca de exercícios: busca, filtro por grupo (com ícones) e subgrupo, carrosséis arrastáveis
 * e adição com um clique. O botão de expandir abre a mesma biblioteca num modal maior;
 * painel e modal compartilham os filtros.
 * @param {object} props
 * @param {object[]} props.items - catálogo [{name, main_group, subgroup, type}]
 * @param {{name: string, subgroups: string[]}[]} props.groups
 * @param {boolean} props.isLoading
 * @param {string|null} props.error
 * @param {function} props.onAdd - (item) => Promise
 * @param {boolean} props.busy - desabilita os botões de adicionar
 */
export function ExerciseLibrary({ items, groups, isLoading, error, onAdd, busy }) {
  const [group, setGroupState] = useState(ALL);
  const [subgroup, setSubgroup] = useState(ALL);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const filters = {
    group,
    subgroup,
    query,
    setQuery,
    setSubgroup,
    // Trocar de grupo volta o subgrupo para "Todos"
    setGroup: (name) => {
      setGroupState(name);
      setSubgroup(ALL);
    },
  };
  const body = { filters, items, groups, isLoading, error, onAdd, busy };

  return (
    <>
      <aside className="panel library">
        <div className="library__head">
          <h2 className="panel__title">Biblioteca de exercícios</h2>
          <button
            type="button"
            className="icon-button"
            onClick={() => setExpanded(true)}
            aria-label="Expandir biblioteca"
            title="Expandir biblioteca"
          >
            <Icon name="maximize" size={18} />
          </button>
        </div>

        <LibraryBody {...body} />
      </aside>

      <FormModal open={expanded} title="Biblioteca de exercícios" wide showClose onClose={() => setExpanded(false)}>
        <div className="library library--modal">
          <LibraryBody {...body} />
        </div>
      </FormModal>
    </>
  );
}
