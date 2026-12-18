/**
 * Componente Card
 */
export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>;
}

/**
 * Card Header
 */
export function CardHeader({ title, subtitle, children }) {
  return (
    <div className="card-header">
      {title && <h2 className="card-title">{title}</h2>}
      {subtitle && <p className="card-subtitle">{subtitle}</p>}
      {children}
    </div>
  );
}

/**
 * Card Body
 */
export function CardBody({ children }) {
  return <div className="card-body">{children}</div>;
}

/**
 * Card Footer
 */
export function CardFooter({ children }) {
  return <div className="card-footer">{children}</div>;
}
