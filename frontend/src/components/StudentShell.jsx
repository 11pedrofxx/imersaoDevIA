import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Icon } from './Icon';
import { initialsOf } from '../utils/initials';

// Itens da navegação do aluno. Só "Treinos" e "Personais" têm tela hoje;
// Records (fase 1.11) e Perfil ainda não existem no app.
const NAV_ITEMS = [
  { label: 'Treinos', to: '/treinos', iconActive: 'home', iconIdle: 'dumbbell-secondary' },
  { label: 'Records', to: null, iconActive: 'trophy-accent', iconIdle: 'trophy-secondary' },
  { label: 'Personais', to: '/meus-personals', iconActive: 'users-accent', iconIdle: 'users-tertiary' },
  { label: 'Perfil', to: null, iconActive: 'user-accent', iconIdle: 'user-tertiary' },
];

/**
 * Moldura da área do aluno: sidebar no desktop e barra inferior no mobile.
 */
export function StudentShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isActive = (to) => to && pathname.startsWith(to);

  return (
    <div className="ss-shell">
      <aside className="ss-side">
        <div className="ss-brand">
          <div className="ss-brand__tile">
            <Icon name="dumbbell" size={18} />
          </div>
          <span className="ss-brand__name">Academia Training</span>
        </div>

        <p className="ss-role">Aluno</p>

        <nav className="ss-nav" aria-label="Navegação do aluno">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.to);
            const content = (
              <>
                <Icon name={active ? item.iconActive : item.iconIdle} size={20} />
                <span>{item.label}</span>
              </>
            );
            return item.to ? (
              <Link key={item.label} to={item.to} className={`ss-nav__item ${active ? 'is-active' : ''}`}>
                {content}
              </Link>
            ) : (
              <span key={item.label} className="ss-nav__item is-disabled" aria-disabled="true">
                {content}
              </span>
            );
          })}
        </nav>

        <div className="ss-spacer" />

        {user && (
          <div className="ss-user">
            <div className="ss-user__avatar">{initialsOf(user.name)}</div>
            <div className="ss-user__info">
              <p className="ss-user__name">{user.name}</p>
              <p className="ss-user__email">{user.email}</p>
            </div>
            <button type="button" className="ss-user__logout" onClick={handleLogout} aria-label="Sair">
              <Icon name="log-out" size={18} />
            </button>
          </div>
        )}
      </aside>

      <main className="ss-main">{children}</main>

      <nav className="ss-tabbar" aria-label="Navegação do aluno">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.to);
          const content = (
            <>
              <Icon name={active ? item.iconActive : item.iconIdle} size={22} />
              <span>{item.label}</span>
            </>
          );
          return item.to ? (
            <Link key={item.label} to={item.to} className={`ss-tab ${active ? 'is-active' : ''}`}>
              {content}
            </Link>
          ) : (
            <span key={item.label} className="ss-tab is-disabled" aria-disabled="true">
              {content}
            </span>
          );
        })}
      </nav>
    </div>
  );
}
