import { describeActivity } from '../../utils/format.js';
import Panel from '../common/Panel.jsx';
import TimeAgo from '../common/TimeAgo.jsx';

export default function ActivityHistory({ entries }) {
  return (
    <Panel title="Activity">
      <ol className="timeline">
        {entries.toReversed().map((entry) => (
          // Entries are only ever added, so the time and action identify one.
          <li key={`${entry.timestamp}-${entry.action}`} className={`timeline__item--${entry.action}`}>
            <strong>{entry.actor.name}</strong> {describeActivity(entry)}
            <span className="table__note">
              <TimeAgo value={entry.timestamp} />
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
