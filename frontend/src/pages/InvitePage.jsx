import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { INVITE_KEY } from './PersonalCodePage';

/**
 * Link de convite do personal (/convite/ABC123). Guarda o código e leva a pessoa ao ponto certo:
 * aluno logado → confirmar o vínculo; sem conta/login → cadastro (o código já vem preenchido no último passo).
 */
export default function InvitePage() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, getUserType, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    sessionStorage.setItem(INVITE_KEY, codigo ?? '');

    if (!isAuthenticated()) {
      navigate('/register', { replace: true });
    } else if (getUserType() === 'student') {
      navigate('/codigo-personal', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="loading">Abrindo convite…</div>;
}
