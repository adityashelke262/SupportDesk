const TONE = { Open: 'info', 'In Progress': 'warning', Resolved: 'success', Closed: 'neutral' };

export default function StatusBadge({ status }) {
  return <span className={`badge badge--${TONE[status]}`}>{status}</span>;
}
