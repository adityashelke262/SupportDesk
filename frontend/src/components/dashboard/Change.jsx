import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

// Compares a figure with the previous period. `unit` is % for growth or "pts" for percentages.
export default function Change({ value, unit, days, isGoodWhenUp }) {
  if (value === null) return <>No data for the previous {days} days</>;
  const Icon = value === 0 ? Minus : value > 0 ? TrendingUp : TrendingDown;
  // Colour only when the direction is clearly good or bad. More tickets is neither.
  const tone =
    isGoodWhenUp && value !== 0 ? `change--${value > 0 ? 'good' : 'bad'}` : 'change--neutral';

  return (
    <>
      <span className={`change ${tone}`}>
        <Icon size={14} aria-hidden="true" />
        {value > 0 && '+'}
        {value}
        {unit}
      </span>{' '}
      vs previous {days} days
    </>
  );
}
