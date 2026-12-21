import { createContext, useState, useEffect } from 'react';
import AuthService from '../services/authService';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Verificar se usuário está autenticado ao carregar
  useEffect(() => {
    const storedUser = AuthService.getUser();
    if (storedUser) {
      setUser(storedUser);
    }
    setIsLoading(false);
  }, []);

  /**
   * Registrar novo Personal
   */
  const registerPersonal = async (email, password, name, specialty) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await AuthService.registerPersonal({
        email,
        password,
        name,
        specialty,
      });

      // Salvar tokens e dados do usuário
      localStorage.setItem('accessToken', result.accessToken);
      localStorage.setItem('refreshToken', result.refreshToken);
      localStorage.setItem('user', JSON.stringify(result.user));

      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Registrar novo Aluno
   */
  const registerStudent = async (email, password, name) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await AuthService.registerStudent({
        email,
        password,
        name,
      });

      // Salvar tokens e dados do usuário
      localStorage.setItem('accessToken', result.accessToken);
      localStorage.setItem('refreshToken', result.refreshToken);
      localStorage.setItem('user', JSON.stringify(result.user));

      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Login de usuário
   */
  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await AuthService.login(email, password);

      // Salvar tokens e dados do usuário
      localStorage.setItem('accessToken', result.accessToken);
      localStorage.setItem('refreshToken', result.refreshToken);
      localStorage.setItem('user', JSON.stringify(result.user));

      setUser(result.user);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Logout
   */
  const logout = async () => {
    setIsLoading(true);

    try {
      await AuthService.logout();
      setUser(null);
      setError(null);
    } catch (err) {
      console.error('Erro ao fazer logout:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Verificar se autenticado
   */
  const isAuthenticated = () => {
    return user !== null && AuthService.isAuthenticated();
  };

  /**
   * Obter tipo de usuário
   */
  const getUserType = () => {
    return user?.type || null;
  };

  /**
   * Mudar senha
   */
  const changePassword = async (currentPassword, newPassword, confirmPassword) => {
    setIsLoading(true);
    setError(null);

    try {
      await AuthService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Atualiza dados do usuário logado (ex.: nome após editar o perfil), em memória e no armazenamento local.
   */
  const updateUser = (changes) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...changes };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  };

  const value = {
    user,
    isLoading,
    error,
    registerPersonal,
    registerStudent,
    login,
    logout,
    isAuthenticated,
    getUserType,
    changePassword,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
