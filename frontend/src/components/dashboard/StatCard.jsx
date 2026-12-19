import { Link } from 'react-router-dom';

// One key figure. `tone` colours the icon, `note` explains the figure, `to` makes it a link.
export default function StatCard({ icon: Icon, label, value, tone = 'primary', note, to }) {
  const content = (
    <>
      <span className="stat-card__header">
        <span className={`stat-card__icon stat-card__icon--${tone}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
        {label}
      </span>
      <span className="stat-card__value">{value}</span>
      {note && <span className="stat-card__note">{note}</span>}
    </>
  );
  return to ? (
    <Link to={to} className="stat-card stat-card--link">
      {content}
    </Link>
  ) : (
    <div className="stat-card">{content}</div>
  );
}
