import '../styles/catalog.css';

/**
 * Campo "Dia" dos formulários de item (musculação e cardio): em que dia do calendário o item entra.
 * @param {object} props
 * @param {string} props.id
 * @param {string} props.value - '' = sem dia
 * @param {function} props.onChange - evento do select (name="day_index")
 * @param {{value: string, label: string}[]} props.options
 */
export function DayRow({ id, value, onChange, options }) {
  return (
    <div className="cardio-row">
      <label htmlFor={id}>Dia</label>
      <select id={id} name="day_index" value={value} onChange={onChange}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
