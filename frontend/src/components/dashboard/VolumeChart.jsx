import { formatDay } from '../../utils/format.js';
import Panel from '../common/Panel.jsx';

const tickets = (count) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`;

// One column per day. Screen readers get each day as a sentence instead of a drawing.
export default function VolumeChart({ days }) {
  const largest = Math.max(1, ...days.map(({ count }) => count));
  const total = days.reduce((sum, { count }) => sum + count, 0);

  return (
    <Panel title="Tickets created">
      <p className="muted">
        {tickets(total)} in the last {days.length} days
      </p>
      <ol className="columns">
        {days.map(({ date, count }) => (
          <li key={date} className="column">
            <span className="visually-hidden">
              {formatDay(date)}: {tickets(count)}
            </span>
            <span className="column__plot" aria-hidden="true">
              {count > 0 && <span className="column__count">{count}</span>}
              <span className="column__bar" style={{ height: `${(count / largest) * 80}%` }} />
            </span>
            <span className="column__day" aria-hidden="true">
              {Number(date.slice(-2))}
            </span>
            <span className="column__tooltip" aria-hidden="true">
              <strong>{tickets(count)}</strong> {formatDay(date)}
            </span>
          </li>
        ))}
      </ol>
      <div className="columns__range muted" aria-hidden="true">
        <span>{formatDay(days[0].date)}</span>
        <span>{formatDay(days.at(-1).date)}</span>
      </div>
    </Panel>
  );
}
