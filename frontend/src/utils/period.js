const DAY = 24 * 60 * 60 * 1000;
const PERIOD = /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/;

const toDateText = (time) => new Date(time).toISOString().slice(0, 10);
const isDate = (text) => !Number.isNaN(Date.parse(text));

// The last days including today, counted in UTC like the API does.
export function lastDays(days) {
  const now = Date.now();
  return { from: toDateText(now - (days - 1) * DAY), to: toDateText(now) };
}

// A period is one value in the address: 2026-12-01..2026-12-19
export const toPeriodText = ({ from, to }) => `${from}..${to}`;

export function parsePeriod(text) {
  const [, from, to] = PERIOD.exec(text) ?? [];
  return from && isDate(from) && isDate(to) && from <= to ? { from, to } : null;
}
