import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Hook para usar autenticação
 * @returns {object} Context de autenticação
 * @throws {Error} Se usado fora do AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }

  return context;
}
