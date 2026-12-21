import { useId } from 'react';
import { useForm } from '../hooks/useForm';
import { Icon } from './Icon';
import { Button } from './Button';
import { DayRow } from './DayRow';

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
    errors.min_series = 'Entre 1 e 20';
  }

  const reps = Number(values.min_reps);
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) {
    errors.min_reps = 'Entre 1 e 100';
  }

  if (values.progression_step !== undefined && values.progression_step !== '') {
    const step = Number(values.progression_step);
    if (Number.isNaN(step) || step < 0 || step > 50) {
      errors.progression_step = 'Entre 0 e 50';
    }
  }

  return errors;
}

/**
 * Cartão de exercício em edição (também usado para adicionar um exercício em branco)
 * @param {object} props
 * @param {{name, min_series, min_reps, notes}} props.initialValues - valores como texto
 * @param {number} [props.order] - posição atual (só na edição)
 * @param {function} props.onSubmit - recebe o payload da API; lança erro se falhar
 * @param {function} props.onCancel
 * @param {function} [props.onDelete] - se informado, mostra a lixeira
 * @param {string} props.submitLabel
 * @param {{value: string, label: string}[]} [props.dayOptions] - se informado, mostra o campo "Dia" do calendário
 */
export function ExerciseForm({ initialValues, order, onSubmit, onCancel, onDelete, submitLabel, dayOptions }) {
  const uid = useId();
  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    initialValues,
    async (current) => {
      const fieldErrors = validateExercise(current);

      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
        return;
      }

      await onSubmit({
        name: current.name.trim(),
        min_series: Number(current.min_series),
        min_reps: Number(current.min_reps),
        progression_step: current.progression_step === undefined || current.progression_step === '' ? null : Number(current.progression_step),
        notes: current.notes.trim() || null,
        ...(dayOptions ? { day_index: current.day_index === '' ? null : Number(current.day_index) } : {}),
      });
    }
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="ex-card ex-card--editing">
      {errors._form && <div className="alert alert--error">{errors._form}</div>}

      <div className="ex-head">
        {order !== undefined && <span className="order-badge">{order}</span>}

        <div className="ex-name-field">
          <label htmlFor={`${uid}-name`} className="sr-only">
            Nome do exercício
          </label>
          <input
            id={`${uid}-name`}
            name="name"
            className="ex-name-input"
            placeholder="Nome do exercício"
            value={values.name}
            onChange={handleChange}
            maxLength={255}
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>

        {onDelete && (
          <button type="button" className="icon-button" onClick={onDelete} aria-label="Remover exercício">
            <Icon name="trash-red" size={18} />
          </button>
        )}
      </div>

      <div className="ex-stats ex-stats--three">
        <StatField
          id={`${uid}-min_series`}
          label="Séries mín."
          name="min_series"
          value={values.min_series}
          onChange={handleChange}
          error={errors.min_series}
          min={1}
          max={20}
        />
        <StatField
          id={`${uid}-min_reps`}
          label="Reps mín."
          name="min_reps"
          value={values.min_reps}
          onChange={handleChange}
          error={errors.min_reps}
          min={1}
          max={100}
        />
        <StatField
          id={`${uid}-progression_step`}
          label="Aumento (kg)"
          name="progression_step"
          value={values.progression_step ?? ''}
          onChange={handleChange}
          error={errors.progression_step}
          min={0}
          max={50}
          step={0.5}
          inputMode="decimal"
          placeholder="Auto"
        />
      </div>
      <p className="ex-hint">Aumento de carga sugerido ao aluno quando ele bate a meta. Vazio = automático; 0 = sem sugestão.</p>

      {dayOptions && (
        <DayRow id={`${uid}-day_index`} value={values.day_index ?? ''} onChange={handleChange} options={dayOptions} />
      )}

      <div className="stat-notes">
        <Icon name="message" size={16} />
        <label htmlFor={`${uid}-notes`} className="sr-only">
          Notas do exercício
        </label>
        <textarea
          id={`${uid}-notes`}
          name="notes"
          rows={1}
          placeholder="Notas (opcional)"
          value={values.notes}
          onChange={handleChange}
          maxLength={2000}
        />
      </div>

      <div className="ex-foot">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" loading={isSubmitting} disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function StatField({ id, label, name, value, onChange, error, min, max, step, inputMode = 'numeric', type = 'number', placeholder }) {
  return (
    <div className="stat">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
      />
      {error && <p className="form-error stat__error">{error}</p>}
    </div>
  );
}
