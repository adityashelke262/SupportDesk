const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
// The API counts days in UTC, so they must be shown in UTC too.
const utcDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

const UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

export function formatDateTime(value) {
  return dateTime.format(new Date(value));
}

// Expects a plain date such as 2026-12-19.
export function formatDay(date) {
  return utcDay.format(new Date(date));
}

export function formatTimeAgo(value, now = Date.now()) {
  const seconds = Math.round((new Date(value) - now) / 1000);
  const [unit, size] = UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? ['second', 1];
  return unit === 'second' ? 'just now' : relative.format(Math.round(seconds / size), unit);
}

// A short reference that is easier to read than the full database id.
export function ticketReference(id) {
  return `#${id.slice(-6).toUpperCase()}`;
}

export function initials(name) {
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words.at(-1)[0] : '')).toUpperCase();
}

export function describeActivity({ action, from, to, assignee }) {
  switch (action) {
    case 'created':
      return 'created the ticket';
    case 'status_changed':
      return `changed the status from ${from} to ${to}`;
    case 'priority_changed':
      return `changed the priority from ${from} to ${to}`;
    case 'assigned':
      return assignee ? `assigned the ticket to ${assignee.name}` : 'assigned the ticket';
    case 'unassigned':
      return assignee ? `unassigned ${assignee.name}` : 'unassigned the ticket';
    default:
      return 'updated the ticket';
  }
}
