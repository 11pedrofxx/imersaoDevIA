import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Icon } from './Icon';
import { NotificationBell } from './NotificationBell';

// Itens do design: só "Treinos" existe hoje; os demais chegam nas fases 1.5 e 1.11
const NAV_ITEMS = [
  { label: 'Alunos', icon: 'users', iconActive: 'users-accent', to: '/alunos', match: ['/alunos'] },
  { label: 'Treinos', icon: 'dumbbell-muted', iconActive: 'dumbbell-nav', to: '/dashboard', match: ['/dashboard', '/treinos'] },
  { label: 'Relatórios', icon: 'chart', iconActive: 'chart-accent', to: '/relatorios', match: ['/relatorios'] },
  { label: 'Códigos', icon: 'hash', iconActive: 'hash-accent', to: '/codigos', match: ['/codigos'] },
  { label: 'Perfil', icon: 'user', iconActive: 'user-accent', to: '/perfil', match: ['/perfil'] },
];

function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

/**
 * Estrutura das telas logadas do personal: sidebar, topbar e conteúdo.
 * @param {object} props
 * @param {string} [props.eyebrow] - texto pequeno acima do título
 * @param {string} props.title
 * @param {ReactNode} [props.search] - campo de busca da topbar
 * @param {ReactNode} [props.actions] - botões da topbar
 */
export function AppShell({ eyebrow, title, search, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isActive = (item) => item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="shell">
      <aside className="shell__sidebar">
        <div className="brand-row">
          <span className="brand-tile">
            <Icon name="dumbbell" size={18} />
          </span>
          <span className="brand-name">Academia Training</span>
        </div>

        <p className="shell__role">Personal trainer</p>

        <nav className="shell__nav" aria-label="Principal">
          {NAV_ITEMS.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                className={`nav-item${isActive(item) ? ' nav-item--active' : ''}`}
                aria-current={isActive(item) ? 'page' : undefined}
              >
                <Icon name={isActive(item) && item.iconActive ? item.iconActive : item.icon} size={20} />
                {item.label}
              </Link>
            ) : (
              <span
                key={item.label}
                className="nav-item nav-item--disabled"
                title="Disponível em breve"
                aria-disabled="true"
              >
                <Icon name={item.icon} size={20} />
                {item.label}
              </span>
            )
          )}
        </nav>

        <div className="shell__spacer" />

        <div className="user-card">
          <span className="avatar">{initialsOf(user?.name)}</span>
          <div className="user-card__info">
            <p className="user-card__name">{user?.name}</p>
            <p className="user-card__mail">{user?.email}</p>
          </div>
          <button type="button" className="icon-button" onClick={handleLogout} aria-label="Sair">
            <Icon name="log-out" size={18} />
          </button>
        </div>
      </aside>

      <div className="shell__main">
        <header className="topbar">
          <div className="topbar__title">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h1 className="topbar__h1">{title}</h1>
          </div>
          <div className="topbar__actions">
            {search}
            {actions}
            <NotificationBell />
            <span className="avatar avatar--topbar" aria-hidden="true">
              {initialsOf(user?.name)}
            </span>
          </div>
        </header>

        <div className="shell__content">{children}</div>
      </div>
    </div>
  );
}
