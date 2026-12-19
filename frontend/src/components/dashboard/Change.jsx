import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

// Growth in percent compared with the previous period. It has no good or bad colour,
// because more tickets can mean more problems or simply more customers.
export default function Change({ value, days }) {
  if (value === null) return <>No data for the previous {days} days</>;
  const Icon = value === 0 ? Minus : value > 0 ? TrendingUp : TrendingDown;

  return (
    <>
      <span className="change">
        <Icon size={14} aria-hidden="true" />
        {value > 0 && '+'}
        {value}%
      </span>{' '}
      vs previous {days} days
    </>
  );
}
