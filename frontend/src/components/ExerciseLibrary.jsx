import { useState } from 'react';
import { EXERCISE_LIBRARY, LIBRARY_GROUPS } from '../data/exerciseLibrary';
import { Icon } from './Icon';

/**
 * Biblioteca de exercícios: busca, filtro por grupo e adição com um clique
 * @param {object} props
 * @param {function} props.onAdd - (name) => Promise
 * @param {boolean} props.busy - desabilita os botões de adicionar
 */
export function ExerciseLibrary({ onAdd, busy }) {
  const [group, setGroup] = useState('Todos');
  const [query, setQuery] = useState('');

  const term = query.trim().toLowerCase();
  const items = EXERCISE_LIBRARY.filter(
    (item) =>
      (group === 'Todos' || item.group === group) &&
      (!term || item.name.toLowerCase().includes(term))
  );

  return (
    <aside className="panel library">
      <h2 className="panel__title">Biblioteca de exercícios</h2>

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

      <div className="chips chips--wrap">
        {['Todos', ...LIBRARY_GROUPS].map((name) => (
          <button
            key={name}
            type="button"
            className={`chip ${group === name ? 'chip--active' : ''}`}
            aria-pressed={group === name}
            onClick={() => setGroup(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <ul className="library__list">
        {items.map((item) => (
          <li key={item.name} className="library__item">
            <div className="library__text">
              <p className="library__name">{item.name}</p>
              <p className="library__group">{item.group}</p>
            </div>
            <button
              type="button"
              className="plus-tile"
              disabled={busy}
              onClick={() => onAdd(item.name)}
              aria-label={`Adicionar ${item.name}`}
            >
              <Icon name="plus-lib" size={14} />
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="library__empty">Nenhum exercício encontrado.</li>}
      </ul>
    </aside>
  );
}
