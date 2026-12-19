import Panel from '../common/Panel.jsx';
import ActivityFeed from './ActivityFeed.jsx';

export default function RecentActivity({ entries, action }) {
  return (
    <Panel title="Recent activity" action={action}>
      {entries.length === 0 && <p className="muted">Nothing has happened yet.</p>}
      <ActivityFeed entries={entries} />
    </Panel>
  );
}
