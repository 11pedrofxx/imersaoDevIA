import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Componente para proteger rotas que requerem autenticação
 * @param {object} props
 * @param {React.ReactNode} props.children - Componente a renderizar se autenticado
 * @param {string} props.requiredRole - Role requerido ('personal' ou 'student')
 * @param {string} props.redirectTo - Caminho para redirecionar se não autenticado
 */
export function ProtectedRoute({
  children,
  requiredRole = null,
  redirectTo = '/login'
}) {
  const { isAuthenticated, getUserType, isLoading } = useAuth();

  // Enquanto carrega, mostrar loader
  if (isLoading) {
    return <div className="loading">Carregando...</div>;
  }

  // Se não autenticado, redirecionar para login
  if (!isAuthenticated()) {
    return <Navigate to={redirectTo} replace />;
  }

  // Se requerido role específico, verificar
  if (requiredRole && getUserType() !== requiredRole) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
