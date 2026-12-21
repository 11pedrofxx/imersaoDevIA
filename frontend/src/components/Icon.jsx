/**
 * Ícone exportado do Figma (SVG em public/icons).
 * Decorativo: o significado fica no texto ou no aria-label do botão.
 */
export function Icon({ name, size = 18, className = '' }) {
  return (
    <img
      src={`/icons/${name}.svg`}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className={`icon ${className}`.trim()}
    />
  );
}
