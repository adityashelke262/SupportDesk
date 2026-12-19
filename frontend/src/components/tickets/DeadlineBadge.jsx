import { CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import { formatDateTime } from '../../utils/format.js';

const ICONS = { danger: TriangleAlert, success: CircleCheck };

// `deadline` comes from utils/sla.js.
export default function DeadlineBadge({ deadline, dueAt }) {
  if (!deadline) return <span className="muted">–</span>;
  const Icon = ICONS[deadline.tone] ?? Clock;
  return (
    <span
      className={`badge badge--${deadline.tone}`}
      title={dueAt ? `Deadline: ${formatDateTime(dueAt)}` : undefined}
    >
      <Icon size={13} aria-hidden="true" />
      {deadline.text}
    </span>
  );
}
