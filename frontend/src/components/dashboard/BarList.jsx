import { Link } from 'react-router-dom';
import Panel from '../common/Panel.jsx';

// Horizontal bars with the name and count written beside each one.
// Every row links to the tickets it counts.
export default function BarList({ title, items, emptyMessage }) {
  const largest = Math.max(1, ...items.map(({ count }) => count));

  return (
    <Panel title={title}>
      {items.length === 0 && <p className="muted">{emptyMessage}</p>}
      <ul className="bar-list">
        {items.map(({ label, count, to }) => (
          <li key={to}>
            <Link to={to} className="bar-row" aria-label={`${label}: ${count}`}>
              <span>{label}</span>
              <span className="bar-row__track">
                <span className="bar-row__bar" style={{ width: `${(count / largest) * 100}%` }} />
                <span className="bar-row__count">{count}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
