import { Link } from 'react-router-dom';
import Panel from '../common/Panel.jsx';

// Horizontal bars with the name and count written beside each one.
// Every row links to the tickets it counts.
export default function BarList({ title, items, filter }) {
  const largest = Math.max(1, ...items.map(({ count }) => count));

  return (
    <Panel title={title}>
      <ul className="bar-list">
        {items.map(({ value, count }) => (
          <li key={value}>
            <Link
              to={`/tickets?${new URLSearchParams({ [filter]: value })}`}
              className="bar-row"
              aria-label={`${value}: ${count}`}
            >
              <span>{value}</span>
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
