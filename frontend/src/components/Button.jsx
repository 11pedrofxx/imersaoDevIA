/**
 * Componente Button reutilizável
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  fullWidth = false,
  onClick,
  className: extraClassName,
  ...rest
}) {
  // A className passada pela tela soma às classes do botão (antes a substituía e o botão perdia o estilo)
  const className = [
    'button',
    `button--${variant}`,
    `button--${size}`,
    fullWidth && 'button--full-width',
    disabled && 'button--disabled',
    extraClassName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={className}
      disabled={disabled || loading}
      onClick={onClick}
      {...rest}
    >
      {loading ? (
        <>
          <span className="button-spinner"></span>
          {children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
