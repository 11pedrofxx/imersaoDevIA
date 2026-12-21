import { Icon } from './Icon';
import { formatKg } from '../constants/workout';

/**
 * Card de record (Figma: "Card/Record"). Usado no resumo do treino e em "Meus records".
 * @param {{exercise: string, detail: string, load: number|string, reps: number|string}} props
 */
export function RecordCard({ exercise, detail, load, reps, as: Tag = 'div', ...rest }) {
  return (
    <Tag className="rec-card" {...rest}>
      <span className="rec-card__tile">
        <Icon name="trophy-gold" size={22} />
      </span>
      <div className="rec-card__info">
        <p className="rec-card__name">{exercise}</p>
        {detail && <p className="rec-card__detail">{detail}</p>}
      </div>
      <div className="rec-card__value">
        <p className="rec-card__load">{formatKg(load)}</p>
        <p className="rec-card__reps">{reps} reps</p>
      </div>
    </Tag>
  );
}
