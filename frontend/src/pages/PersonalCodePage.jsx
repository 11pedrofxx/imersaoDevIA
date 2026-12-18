import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from '../hooks/useForm';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Card, CardHeader, CardBody } from '../components/Card';

// TODO: Implementar com PersonalService na FASE 1.5
export default function PersonalCodePage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');

  const { values, errors, isSubmitting, handleChange, handleSubmit } = useForm(
    { code: '' },
    async (values) => {
      try {
        setFormError('');

        // Validar código
        if (!values.code || values.code.trim().length === 0) {
          setFormError('Digite o código do seu personal');
          return;
        }

        // TODO: Chamar API para vincular aluno ao personal
        // await personalService.linkStudent(values.code);

        // Por enquanto, apenas redirecionar
        navigate('/treinos');
      } catch (err) {
        setFormError(err.message || 'Erro ao vincular personal');
      }
    }
  );

  return (
    <div className="page-container">
      <div className="auth-container">
        <Card>
          <CardHeader
            title="Bem-vindo!"
            subtitle="Insira o código do seu personal para começar"
          />

          <CardBody>
            <form onSubmit={handleSubmit}>
              {formError && (
                <div className="alert alert--error">{formError}</div>
              )}

              <div className="info-box">
                <p>Seu personal trainer fornecerá um código para você vinculá-lo à sua conta.</p>
              </div>

              <Input
                label="Código do Personal"
                name="code"
                type="text"
                placeholder="Ex: ABC123"
                value={values.code.toUpperCase()}
                onChange={(e) => {
                  e.target.value = e.target.value.toUpperCase();
                  handleChange(e);
                }}
                error={errors.code}
                required
                autoComplete="off"
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Vinculando...' : 'Vincular Personal'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => navigate('/treinos')}
                disabled={isSubmitting}
              >
                Pular por enquanto
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
