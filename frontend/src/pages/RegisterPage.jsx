import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useForm } from '../hooks/useForm';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '../components/Card';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registerPersonal, registerStudent, error: authError } = useAuth();
  // null, 'personal', 'student'. Quem chega por um link de convite já começa como aluno
  const [userType, setUserType] = useState(() => (sessionStorage.getItem('inviteCode') ? 'student' : null));
  const [formError, setFormError] = useState('');

  const initialValues = {
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    specialty: '', // para personal
  };

  const { values, errors, isSubmitting, handleChange, handleSubmit } = useForm(
    initialValues,
    async (values) => {
      try {
        setFormError('');

        // Validar confirmação de senha
        if (values.password !== values.confirmPassword) {
          setFormError('As senhas não conferem');
          return;
        }

        // Registrar baseado no tipo
        if (userType === 'personal') {
          await registerPersonal(
            values.email,
            values.password,
            values.name,
            values.specialty
          );
          navigate('/dashboard');
        } else if (userType === 'student') {
          await registerStudent(values.email, values.password, values.name);
          navigate('/codigo-personal');
        }
      } catch (err) {
        setFormError(err.message || 'Erro ao registrar');
      }
    }
  );

  // Tela inicial - escolher tipo de registro
  if (!userType) {
    return (
      <div className="page-container">
        <div className="auth-container">
          <Card>
            <CardHeader
              title="Academia Training"
              subtitle="Escolha como você quer se registrar"
            />

            <CardBody>
              <div className="register-options">
                <Button
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => setUserType('personal')}
                  className="register-option"
                >
                  <div className="register-option-content">
                    <h3>Personal Trainer</h3>
                    <p>Crie conta para gerenciar treinos</p>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => setUserType('student')}
                  className="register-option"
                >
                  <div className="register-option-content">
                    <h3>Aluno</h3>
                    <p>Crie conta para acompanhar treinos</p>
                  </div>
                </Button>
              </div>
            </CardBody>

            <CardFooter>
              <p>
                Já tem conta?{' '}
                <Link to="/login" className="link">
                  Faça login
                </Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    );
  }

  // Tela de registro
  return (
    <div className="page-container">
      <div className="auth-container">
        <Card>
          <CardHeader
            title="Academia Training"
            subtitle={`Registrar como ${
              userType === 'personal' ? 'Personal Trainer' : 'Aluno'
            }`}
          />

          <CardBody>
            <form onSubmit={handleSubmit}>
              {(formError || authError) && (
                <div className="alert alert--error">
                  {formError || authError}
                </div>
              )}

              <Input
                label="Nome"
                name="name"
                type="text"
                placeholder="Seu nome completo"
                value={values.name}
                onChange={handleChange}
                error={errors.name}
                required
              />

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
                placeholder="Mínimo 8 caracteres"
                value={values.password}
                onChange={handleChange}
                error={errors.password}
                required
              />

              <Input
                label="Confirmar Senha"
                name="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={values.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                required
              />

              {userType === 'personal' && (
                <Input
                  label="Especialidade"
                  name="specialty"
                  type="text"
                  placeholder="Ex: Musculação, CrossFit"
                  value={values.specialty}
                  onChange={handleChange}
                />
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Registrando...' : 'Criar Conta'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => setUserType(null)}
                disabled={isSubmitting}
              >
                Voltar
              </Button>
            </form>
          </CardBody>

          <CardFooter>
            <p>
              Já tem conta?{' '}
              <Link to="/login" className="link">
                Faça login
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
