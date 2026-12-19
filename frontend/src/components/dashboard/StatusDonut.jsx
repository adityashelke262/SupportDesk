import { Link } from 'react-router-dom';
import Panel from '../common/Panel.jsx';

const GAP = 0.8;
const COLORS = {
  Open: 'var(--color-status-open)',
  'In Progress': 'var(--color-status-in-progress)',
  Resolved: 'var(--color-status-resolved)',
  Closed: 'var(--color-status-closed)',
};

// Each slice is the same circle, drawn as one dash. pathLength makes the circle 100 units long.
function toSlices(items, total) {
  let start = 0;
  return items
    .filter(({ count }) => count > 0)
    .map(({ label, count }) => {
      const size = (count / total) * 100;
      const slice = { label, start, length: size === 100 ? 100 : Math.max(0.5, size - GAP) };
      start += size;
      return slice;
    });
}

// The ring is decoration for screen readers. The list beside it holds every value.
export default function StatusDonut({ title, items }) {
  const total = items.reduce((sum, { count }) => sum + count, 0);

  return (
    <Panel title={title}>
      <div className="donut">
        <div className="donut__ring" aria-hidden="true">
          <svg viewBox="0 0 42 42">
            <circle className="donut__track" cx="21" cy="21" r="17" />
            {toSlices(items, total).map(({ label, start, length }) => (
              <circle
                key={label}
                className="donut__slice"
                cx="21"
                cy="21"
                r="17"
                pathLength="100"
                stroke={COLORS[label]}
                strokeDasharray={`${length} ${100 - length}`}
                strokeDashoffset={-start}
              />
            ))}
          </svg>
          <p className="donut__total">
            <strong>{total}</strong>
            {total === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
        <ul className="donut__legend">
          {items.map(({ label, count, to }) => (
            <li key={label}>
              <Link to={to} className="donut__row" aria-label={`${label}: ${count}`}>
                <span className="swatch" style={{ background: COLORS[label] }} />
                <span>{label}</span>
                <strong>{count}</strong>
                <span className="muted">{total ? Math.round((count / total) * 100) : 0}%</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
