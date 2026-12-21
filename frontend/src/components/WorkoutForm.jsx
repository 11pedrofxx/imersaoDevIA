import { useId } from 'react';
import { useForm } from '../hooks/useForm';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Button } from './Button';

export const PERIOD_LABELS = { week: 'Semana', month: 'Mês' };

/**
 * Validação local (espelha as regras do backend; o backend é a fonte final)
 */
function validateWorkout(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Nome é obrigatório';
  } else if (values.name.trim().length > 255) {
    errors.name = 'Nome deve ter máximo 255 caracteres';
  }

  if (!['week', 'month'].includes(values.period)) {
    errors.period = 'Escolha o período do treino';
  }

  return errors;
}

/**
 * Formulário de treino (criar e editar)
 * @param {object} props
 * @param {{name, period, description}} props.initialValues
 * @param {function} props.onSubmit - recebe {name, period, description}; lança erro se falhar
 * @param {string} props.submitLabel
 * @param {function} [props.onCancel]
 */
export function WorkoutForm({ initialValues, onSubmit, submitLabel, onCancel }) {
  const uid = useId();
  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    initialValues,
    async (current) => {
      const fieldErrors = validateWorkout(current);

      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
        return;
      }

      await onSubmit({
        name: current.name.trim(),
        period: current.period,
        description: current.description.trim(),
      });
    }
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {errors._form && <div className="alert alert--error">{errors._form}</div>}

      <Input
        label="Nome do treino"
        name="name"
        id={`${uid}-name`}
        placeholder="Ex: Treino Semana 1"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        maxLength={255}
        required
      />

      <fieldset className="form-group form-fieldset">
        <legend className="form-label">
          Período<span className="required">*</span>
        </legend>

        <div className="radio-group">
          {Object.entries(PERIOD_LABELS).map(([value, label]) => (
            <label key={value} className="radio-option">
              <input
                type="radio"
                name="period"
                value={value}
                checked={values.period === value}
                onChange={handleChange}
              />
              {label}
            </label>
          ))}
        </div>

        {errors.period && <p className="form-error">{errors.period}</p>}
      </fieldset>

      <Textarea
        label="Descrição (opcional)"
        name="description"
        id={`${uid}-description`}
        placeholder="Observações para o aluno"
        value={values.description}
        onChange={handleChange}
        error={errors.description}
        maxLength={2000}
        rows={3}
      />

      <div className="form-actions">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
        <Button type="submit" variant="primary" loading={isSubmitting} disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
