import { ACTIVE_STATUSES } from './constants.js';
import { formatDuration } from './format.js';

const TWO_HOURS = 2 * 60 * 60 * 1000;

// Describes one deadline. `doneAt` is when the work was finished, if it was.
export function describeDeadline(dueAt, doneAt, now = Date.now()) {
  if (!dueAt) return null;
  const due = new Date(dueAt).getTime();
  if (doneAt) {
    return new Date(doneAt).getTime() <= due
      ? { tone: 'success', text: 'Met' }
      : { tone: 'danger', text: 'Missed' };
  }
  if (due < now) return { tone: 'danger', text: `Overdue by ${formatDuration(now - due)}` };
  return {
    tone: due - now < TWO_HOURS ? 'warning' : 'neutral',
    text: `Due in ${formatDuration(due - now)}`,
  };
}

// The deadline that matters most for a ticket at this moment.
export function describeTicketDeadline({ status, dueAt, resolvedAt, resolutionDueAt }, now) {
  return ACTIVE_STATUSES.includes(status)
    ? describeDeadline(dueAt, null, now)
    : describeDeadline(resolutionDueAt, resolvedAt, now);
}
