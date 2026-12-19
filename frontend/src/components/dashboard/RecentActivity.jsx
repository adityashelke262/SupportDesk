import { Link } from 'react-router-dom';
import { describeActivity } from '../../utils/format.js';
import Avatar from '../common/Avatar.jsx';
import Panel from '../common/Panel.jsx';
import TimeAgo from '../common/TimeAgo.jsx';

export default function RecentActivity({ entries }) {
  return (
    <Panel title="Recent activity">
      {entries.length === 0 && <p className="muted">Nothing has happened yet.</p>}
      <ul className="feed">
        {entries.map((entry) => (
          <li key={`${entry.ticketId}-${entry.timestamp}-${entry.action}`} className="feed__item">
            <Avatar name={entry.actor} />
            <div>
              <p>
                <strong>{entry.actor}</strong> {describeActivity(entry)}
              </p>
              <Link to={`/tickets/${entry.ticketId}`} className="feed__link">
                {entry.title}
              </Link>
              <span className="table__note">
                <TimeAgo value={entry.timestamp} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
