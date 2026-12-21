import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useForm } from '../hooks/useForm';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '../components/Card';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, error: authError } = useAuth();
  const [formError, setFormError] = useState('');

  const { values, errors, isSubmitting, handleChange, handleSubmit } = useForm(
    { email: '', password: '' },
    async (values) => {
      try {
        setFormError('');

        const result = await login(values.email, values.password);

        // Redirecionar baseado no tipo de usuário
        if (result.user.type === 'personal') {
          navigate('/dashboard');
        } else {
          navigate('/treinos');
        }
      } catch (err) {
        setFormError(err.message || 'Erro ao fazer login');
      }
    }
  );

  return (
    <div className="page-container">
      <div className="auth-container">
        <Card>
          <CardHeader
            title="Academia Training"
            subtitle="Faça login para continuar"
          />

          <CardBody>
            <form onSubmit={handleSubmit}>
              {(formError || authError) && (
                <div className="alert alert--error">
                  {formError || authError}
                </div>
              )}

              <Input
                label="Email"
                name="email"
                type="email"
                placeholder="seu@email.com"
                value={values.email}
                onChange={handleChange}
                error={errors.email}
                required
              />

              <Input
                label="Senha"
                name="password"
                type="password"
                placeholder="••••••••"
                value={values.password}
                onChange={handleChange}
                error={errors.password}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          </CardBody>

          <CardFooter>
            <div className="auth-links">
              <p>
                Não tem conta?{' '}
                <Link to="/register" className="link">
                  Crie uma agora
                </Link>
              </p>
              <p>
                {/* A recuperação de senha por e-mail ainda não existe: avisa em vez de levar a uma página quebrada */}
                <button
                  type="button"
                  className="link link--button"
                  onClick={() => toast('Recuperação de senha ainda não está disponível.', { icon: 'ℹ️' })}
                >
                  Esqueceu sua senha?
                </button>
              </p>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
