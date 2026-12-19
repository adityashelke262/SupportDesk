// Growth in percent, or null when there is nothing to compare with.
export function growth(current, previous) {
  return previous ? Math.round(((current - previous) / previous) * 100) : null;
}

// The difference between two percentages, in percentage points.
export function pointChange(current, previous) {
  return current === null || previous === null ? null : current - previous;
}
