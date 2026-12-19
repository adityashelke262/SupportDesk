export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

// Days are counted in UTC throughout the API.
export const startOfToday = () => new Date(new Date().setUTCHours(0, 0, 0, 0));
export const toDateText = (date) => date.toISOString().slice(0, 10);

// Both dates are inclusive; `end` is the first moment after the period.
export function toPeriod({ from, to }) {
  return { start: new Date(from), end: new Date(new Date(to).getTime() + DAY) };
}

export const within = ({ start, end }) => ({ $gte: start, $lt: end });
