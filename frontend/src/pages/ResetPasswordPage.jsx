import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthService from '../services/authService';
import { useForm } from '../hooks/useForm';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '../components/Card';

/**
 * Criar nova senha (proposta UX/UI, fase 2.1): abre pelo link do e-mail (?token=...).
 * Link usado ou expirado mostra o erro do servidor com atalho para pedir outro.
 */
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [formError, setFormError] = useState('');

  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    { newPassword: '', confirmPassword: '' },
    async (current) => {
      const found = {};
      if (current.newPassword.length < 8) found.newPassword = 'Mínimo de 8 caracteres';
      if (current.confirmPassword !== current.newPassword) found.confirmPassword = 'As senhas não conferem';

      if (Object.keys(found).length > 0) {
        setFormErrors(found);
        return;
      }

      try {
        setFormError('');
        await AuthService.resetPassword({
          token,
          newPassword: current.newPassword,
          confirmPassword: current.confirmPassword,
        });
        toast.success('Senha redefinida. Entre com a nova senha.');
        navigate('/login', { replace: true });
      } catch (err) {
        setFormError(err.message || 'Não foi possível redefinir a senha.');
      }
    }
  );

  if (!token) {
    return (
      <div className="page-container">
        <div className="auth-container">
          <Card>
            <CardHeader title="Academia Training" subtitle="Este link de redefinição não é válido." />
            <CardBody>
              <Link to="/esqueci-senha" className="button button--primary button--lg button--full-width">
                Pedir um novo link
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="auth-container">
        <Card>
          <CardHeader title="Academia Training" subtitle="Crie uma nova senha para sua conta." />

          <CardBody>
            <form onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="alert alert--error">
                  {formError}{' '}
                  <Link to="/esqueci-senha" className="link">
                    Pedir um novo link
                  </Link>
                </div>
              )}

              <Input
                label="Nova senha"
                name="newPassword"
                type="password"
                placeholder="Mínimo de 8 caracteres"
                value={values.newPassword}
                onChange={handleChange}
                error={errors.newPassword}
                autoComplete="new-password"
                required
              />

              <Input
                label="Confirmar nova senha"
                name="confirmPassword"
                type="password"
                placeholder="Repita a nova senha"
                value={values.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                autoComplete="new-password"
                required
              />

              <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
              </Button>
            </form>
          </CardBody>

          <CardFooter>
            <div className="auth-links">
              <p>
                <Link to="/login" className="link">
                  Voltar para o login
                </Link>
              </p>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
