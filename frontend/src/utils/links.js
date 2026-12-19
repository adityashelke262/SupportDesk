import { toPeriodText } from './period.js';

// The address of a ticket list with filters, so every figure can open the tickets it counts.
export const ticketsLink = (filters) => `/tickets?${new URLSearchParams(filters)}`;

// Turns counted values from the API into chart rows that link to the same tickets.
export const toChartItems = (counts, filter, period) =>
  counts.map(({ value, count }) => ({
    label: value,
    count,
    to: ticketsLink({ [filter]: value, created: toPeriodText(period) }),
  }));
