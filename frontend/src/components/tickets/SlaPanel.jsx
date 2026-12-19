import { formatDateTime } from '../../utils/format.js';
import { describeDeadline } from '../../utils/sla.js';
import Panel from '../common/Panel.jsx';
import DeadlineBadge from './DeadlineBadge.jsx';

// How much of the allowed time has passed, from 0 to 100.
function elapsedPercent(startedAt, dueAt, doneAt) {
  const start = new Date(startedAt).getTime();
  const now = doneAt ? new Date(doneAt).getTime() : Date.now();
  const share = (now - start) / (new Date(dueAt).getTime() - start);
  return Math.min(100, Math.max(0, share * 100));
}

function Target({ label, startedAt, dueAt, doneAt }) {
  const deadline = describeDeadline(dueAt, doneAt);
  if (!deadline) return null;
  return (
    <li className="target">
      <div className="target__header">
        <strong>{label}</strong>
        <DeadlineBadge deadline={deadline} />
      </div>
      <div className="meter" aria-hidden="true">
        <span
          className={`meter__fill meter__fill--${deadline.tone}`}
          style={{ width: `${elapsedPercent(startedAt, dueAt, doneAt)}%` }}
        />
      </div>
      <span className="table__note">Deadline {formatDateTime(dueAt)}</span>
    </li>
  );
}

export default function SlaPanel({ ticket }) {
  // Tickets from before service levels existed have no targets.
  if (!ticket.resolutionDueAt) return null;
  return (
    <Panel title="Service level">
      <ul className="target-list">
        <Target
          label="First response"
          startedAt={ticket.createdAt}
          dueAt={ticket.firstResponseDueAt}
          doneAt={ticket.firstRespondedAt}
        />
        <Target
          label="Resolution"
          startedAt={ticket.slaStartedAt}
          dueAt={ticket.resolutionDueAt}
          doneAt={ticket.resolvedAt}
        />
      </ul>
    </Panel>
  );
}
