import { useId } from 'react';
import { useForm } from '../hooks/useForm';
import { Icon } from './Icon';
import { Button } from './Button';
import { StatField } from './ExerciseForm';
import { DayRow } from './DayRow';
import { CARDIO_MOMENT_OPTIONS } from '../constants/workout';
import '../styles/catalog.css';

/** "5,5" ou "5.5" -> 5.5; vazio -> null; inválido -> NaN */
function parseDecimal(text) {
  const trimmed = String(text).trim().replace(',', '.');
  return trimmed === '' ? null : Number(trimmed);
}

/**
 * Validação local das faixas aceitas pelo backend
 */
function validateCardio(values) {
  const errors = {};

  if (!values.name.trim()) errors.name = 'Modalidade é obrigatória';

  const duration = Number(values.duration_min);
  if (!Number.isInteger(duration) || duration < 1 || duration > 600) errors.duration_min = 'Entre 1 e 600';

  const distance = parseDecimal(values.distance_km);
  if (Number.isNaN(distance) || (distance !== null && (distance < 0.1 || distance > 1000))) {
    errors.distance_km = 'Entre 0,1 e 1000';
  }

  const hr = parseDecimal(values.target_hr);
  if (Number.isNaN(hr) || (hr !== null && (!Number.isInteger(hr) || hr < 40 || hr > 230))) {
    errors.target_hr = 'Entre 40 e 230';
  }

  return errors;
}

/**
 * Cartão de cardio em edição (também usado para adicionar um item de cardio)
 * @param {object} props
 * @param {{name, duration_min, distance_km, intensity, target_hr, cardio_moment, notes}} props.initialValues - texto
 * @param {number} [props.order] - posição atual (só na edição)
 * @param {string[]} [props.modalities] - sugestões de modalidade (Esteira, Bicicleta ergométrica...)
 * @param {function} props.onSubmit - recebe o payload da API (sem o type); lança erro se falhar
 * @param {function} props.onCancel
 * @param {function} [props.onDelete] - se informado, mostra a lixeira
 * @param {string} props.submitLabel
 * @param {{value: string, label: string}[]} [props.dayOptions] - se informado, mostra o campo "Dia" do calendário
 */
export function CardioForm({ initialValues, order, modalities = [], onSubmit, onCancel, onDelete, submitLabel, dayOptions }) {
  const uid = useId();
  const { values, errors, isSubmitting, handleChange, handleSubmit, setFormErrors } = useForm(
    initialValues,
    async (current) => {
      const fieldErrors = validateCardio(current);

      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
        return;
      }

      await onSubmit({
        name: current.name.trim(),
        duration_min: Number(current.duration_min),
        distance_km: parseDecimal(current.distance_km),
        intensity: current.intensity.trim() || null,
        target_hr: parseDecimal(current.target_hr),
        cardio_moment: current.cardio_moment,
        notes: current.notes.trim() || null,
        ...(dayOptions ? { day_index: current.day_index === '' ? null : Number(current.day_index) } : {}),
      });
    }
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="ex-card ex-card--editing ex-card--cardio">
      {errors._form && <div className="alert alert--error">{errors._form}</div>}

      <div className="ex-head">
        {order !== undefined && <span className="order-badge">{order}</span>}
        <Icon name="activity-accent" size={18} />

        <div className="ex-name-field">
          <label htmlFor={`${uid}-name`} className="sr-only">
            Modalidade de cardio
          </label>
          <input
            id={`${uid}-name`}
            name="name"
            className="ex-name-input"
            placeholder="Modalidade (ex.: Esteira)"
            list={`${uid}-modalities`}
            value={values.name}
            onChange={handleChange}
            maxLength={255}
          />
          <datalist id={`${uid}-modalities`}>
            {modalities.map((modality) => (
              <option key={modality} value={modality} />
            ))}
          </datalist>
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>

        {onDelete && (
          <button type="button" className="icon-button" onClick={onDelete} aria-label="Remover cardio">
            <Icon name="trash-red" size={18} />
          </button>
        )}
      </div>

      <div className="ex-stats ex-stats--three">
        <StatField
          id={`${uid}-duration_min`}
          label="Duração (min)"
          name="duration_min"
          value={values.duration_min}
          onChange={handleChange}
          error={errors.duration_min}
          min={1}
          max={600}
        />
        <StatField
          id={`${uid}-distance_km`}
          label="Distância (km)"
          name="distance_km"
          value={values.distance_km}
          onChange={handleChange}
          error={errors.distance_km}
          type="text"
          inputMode="decimal"
        />
        <StatField
          id={`${uid}-target_hr`}
          label="FC alvo (bpm)"
          name="target_hr"
          value={values.target_hr}
          onChange={handleChange}
          error={errors.target_hr}
          min={40}
          max={230}
        />
      </div>

      <div className="cardio-row">
        <label htmlFor={`${uid}-intensity`}>Intensidade</label>
        <input
          id={`${uid}-intensity`}
          name="intensity"
          placeholder="PSE, velocidade ou inclinação (ex.: PSE 6)"
          value={values.intensity}
          onChange={handleChange}
          maxLength={100}
        />
      </div>

      <div className="cardio-row">
        <label htmlFor={`${uid}-cardio_moment`}>Momento no treino</label>
        <select
          id={`${uid}-cardio_moment`}
          name="cardio_moment"
          value={values.cardio_moment}
          onChange={handleChange}
        >
          {CARDIO_MOMENT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {dayOptions && (
        <DayRow id={`${uid}-day_index`} value={values.day_index ?? ''} onChange={handleChange} options={dayOptions} />
      )}

      <div className="stat-notes">
        <Icon name="message" size={16} />
        <label htmlFor={`${uid}-notes`} className="sr-only">
          Observações do cardio
        </label>
        <textarea
          id={`${uid}-notes`}
          name="notes"
          rows={1}
          placeholder="Observações (opcional)"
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
