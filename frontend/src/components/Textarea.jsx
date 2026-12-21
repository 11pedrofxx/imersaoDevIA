/**
 * Componente Textarea reutilizável (mesmo padrão visual do Input)
 */
export function Textarea({
  label,
  name,
  id,
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  rows = 3,
  maxLength,
  ...rest
}) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id ?? name} className="form-label">
          {label}
        </label>
      )}

      <textarea
        id={id ?? name}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        rows={rows}
        maxLength={maxLength}
        className={`form-input form-textarea ${error ? 'form-input--error' : ''}`}
        {...rest}
      />

      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
