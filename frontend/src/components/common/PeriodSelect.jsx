import { PERIOD_DAYS } from '../../hooks/usePeriod.js';
import Segmented from './Segmented.jsx';

const OPTIONS = PERIOD_DAYS.map((days) => ({ value: days, label: `${days} days` }));

export default function PeriodSelect({ days, onChange }) {
  return <Segmented label="Period" options={OPTIONS} value={days} onChange={onChange} />;
}
