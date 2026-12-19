export default function StatCard({ icon: Icon, label, value }) {
  return (
    <article className="stat-card">
      <div className="stat-card__header">
        <span className="stat-card__icon">
          <Icon size={18} aria-hidden="true" />
        </span>
        {label}
      </div>
      <p className="stat-card__value">{value}</p>
    </article>
  );
}
