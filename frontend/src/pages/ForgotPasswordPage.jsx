import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthService from '../services/authService';
import { useForm } from '../hooks/useForm';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '../components/Card';

/**
 * Recuperar senha (proposta UX/UI, fase 2.1): pede o e-mail e envia o link de redefinição.
 * A resposta é a mesma exista ou não a conta, para não revelar quem tem cadastro.
 */
export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');

  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    { email: '' },
    async (current) => {
      const email = current.email.trim();

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        setFormErrors({ email: 'Informe um e-mail válido' });
        return;
      }

      try {
        setFormError('');
        await AuthService.forgotPassword(email);
        setSent(true);
      } catch (err) {
        setFormError(err.message || 'Não foi possível enviar o link. Tente novamente.');
      }
    }
  );

  return (
    <div className="page-container">
      <div className="auth-container">
        <Card>
          <CardHeader
            title="Academia Training"
            subtitle="Informe seu e-mail e enviaremos um link para criar uma nova senha."
          />

          <CardBody>
            <form onSubmit={handleSubmit} noValidate>
              {formError && <div className="alert alert--error">{formError}</div>}

              <Input
                label="Email"
                name="email"
                type="email"
                placeholder="seu@email.com"
                value={values.email}
                onChange={handleChange}
                error={errors.email}
                autoComplete="email"
                required
              />

              <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? 'Enviando...' : 'Enviar link'}
              </Button>
            </form>

            {sent && (
              <div className="alert alert--success" role="status">
                Se o e-mail estiver cadastrado, você receberá o link em instantes. Confira também a caixa de spam.
              </div>
            )}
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
