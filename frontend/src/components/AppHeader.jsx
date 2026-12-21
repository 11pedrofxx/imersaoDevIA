import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from './Button';

/**
 * Cabeçalho das telas logadas: marca, usuário e sair
 */
export function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="app-header">
      <Link to="/dashboard" className="app-header__brand">
        Academia Training
      </Link>

      <div className="app-header__user">
        <span className="app-header__name">{user?.name}</span>
        <Button size="sm" variant="outline" onClick={handleLogout}>
          Sair
        </Button>
      </div>
    </header>
  );
}
