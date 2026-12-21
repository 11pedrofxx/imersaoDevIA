import { useId } from 'react';
import { useForm } from '../hooks/useForm';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { PERIOD_LABELS } from '../constants/workout';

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
 * Campos do treino (nome, período, descrição).
 * Os botões ficam na topbar da página, ligados ao form pelo `id`.
 * @param {object} props
 * @param {string} props.id - id do <form>, usado pelo botão de salvar
 * @param {{name, period, description}} props.initialValues
 * @param {function} props.onSubmit - recebe {name, period, description}; lança erro se falhar
 */
export function WorkoutForm({ id, initialValues, onSubmit }) {
  const uid = useId();
  const { values, errors, handleChange, handleSubmit, setFormErrors } = useForm(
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
    <form id={id} onSubmit={handleSubmit} noValidate className="workout-form">
      {errors._form && <div className="alert alert--error">{errors._form}</div>}

      <Input
        label="Nome do treino"
        name="name"
        id={`${uid}-name`}
        placeholder="Ex.: Treino A – Upper Body"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        maxLength={255}
        required
      />

      <fieldset className="form-group form-fieldset">
        <legend className="form-label">Período</legend>

        <div className="segmented" role="radiogroup" aria-label="Período">
          {Object.entries(PERIOD_LABELS).map(([value, label]) => (
            <label
              key={value}
              className={`segmented__item ${values.period === value ? 'segmented__item--active' : ''}`}
            >
              <input
                type="radio"
                name="period"
                value={value}
                checked={values.period === value}
                onChange={handleChange}
                className="sr-only"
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
        placeholder="Ex.: Peito, costas e ombros"
        value={values.description}
        onChange={handleChange}
        maxLength={2000}
        rows={4}
      />
    </form>
  );
}
