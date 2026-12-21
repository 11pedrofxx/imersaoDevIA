import { useId } from 'react';
import { useForm } from '../hooks/useForm';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Button } from './Button';

/**
 * Validação local das faixas aceitas pelo backend
 */
function validateExercise(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Nome é obrigatório';
  }

  const series = Number(values.min_series);
  if (!Number.isInteger(series) || series < 1 || series > 20) {
    errors.min_series = 'Séries devem ser um número entre 1 e 20';
  }

  const reps = Number(values.min_reps);
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) {
    errors.min_reps = 'Repetições devem ser um número entre 1 e 100';
  }

  if (values.order !== '' && (!Number.isInteger(Number(values.order)) || Number(values.order) < 1)) {
    errors.order = 'Ordem deve ser um número inteiro maior ou igual a 1';
  }

  return errors;
}

/**
 * Formulário de exercício (adicionar e editar)
 * @param {object} props
 * @param {{name, min_series, min_reps, notes, order}} props.initialValues
 * @param {function} props.onSubmit - recebe o payload da API; lança erro se falhar
 * @param {string} props.submitLabel
 * @param {function} props.onCancel
 */
export function ExerciseForm({ initialValues, onSubmit, submitLabel, onCancel }) {
  // id único por instância: pode haver outro formulário com os mesmos names na página
  const uid = useId();
  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    initialValues,
    async (current) => {
      const fieldErrors = validateExercise(current);

      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
        return;
      }

      const payload = {
        name: current.name.trim(),
        min_series: Number(current.min_series),
        min_reps: Number(current.min_reps),
        notes: current.notes.trim() || null,
      };

      // Ordem só é enviada se preenchida (senão o backend coloca no fim)
      if (current.order !== '') {
        payload.order = Number(current.order);
      }

      await onSubmit(payload);
    }
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="exercise-form">
      {errors._form && <div className="alert alert--error">{errors._form}</div>}

      <Input
        label="Nome do exercício"
        name="name"
        id={`${uid}-name`}
        placeholder="Ex: Supino reto"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        maxLength={255}
        required
      />

      <div className="form-row">
        <Input
          label="Séries mínimas"
          name="min_series"
          id={`${uid}-min_series`}
          type="number"
          min={1}
          max={20}
          value={values.min_series}
          onChange={handleChange}
          error={errors.min_series}
          required
        />

        <Input
          label="Repetições mínimas"
          name="min_reps"
          id={`${uid}-min_reps`}
          type="number"
          min={1}
          max={100}
          value={values.min_reps}
          onChange={handleChange}
          error={errors.min_reps}
          required
        />

        <Input
          label="Posição"
          name="order"
          id={`${uid}-order`}
          type="number"
          min={1}
          placeholder="Fim"
          value={values.order}
          onChange={handleChange}
          error={errors.order}
        />
      </div>

      <Textarea
        label="Notas (opcional)"
        name="notes"
        id={`${uid}-notes`}
        placeholder="Ex: manter a coluna neutra"
        value={values.notes}
        onChange={handleChange}
        maxLength={2000}
        rows={2}
      />

      <div className="form-actions">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={isSubmitting} disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
