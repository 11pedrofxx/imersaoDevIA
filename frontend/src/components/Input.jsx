/**
 * Componente Input reutilizável
 */
export function Input({
  label,
  name,
  id,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  required = false,
  ...rest
}) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id ?? name} className="form-label">
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}

      <input
        id={id ?? name}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`form-input ${error ? 'form-input--error' : ''}`}
        {...rest}
      />

      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
