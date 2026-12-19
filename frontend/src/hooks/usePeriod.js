import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { lastDays } from '../utils/period.js';

export const PERIOD_DAYS = [7, 14, 30, 90];
const DEFAULT_DAYS = 14;

// The chosen period lives in the address, like the filters of a list.
export function usePeriod() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = Number(searchParams.get('days'));
  const days = PERIOD_DAYS.includes(requested) ? requested : DEFAULT_DAYS;
  const period = useMemo(() => lastDays(days), [days]);

  return { days, period, setDays: (next) => setSearchParams({ days: next }) };
}
