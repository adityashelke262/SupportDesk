import { ChevronDown, ChevronUp, Equal, TriangleAlert } from 'lucide-react';

// The icon differs as well as the colour, so the meaning never depends on colour alone.
const STYLES = {
  Low: { tone: 'neutral', icon: ChevronDown },
  Medium: { tone: 'info', icon: Equal },
  High: { tone: 'warning', icon: ChevronUp },
  Critical: { tone: 'danger', icon: TriangleAlert },
};

export default function PriorityBadge({ priority }) {
  const { tone, icon: Icon } = STYLES[priority];
  return (
    <span className={`badge badge--${tone}`}>
      <Icon size={13} aria-hidden="true" />
      {priority}
    </span>
  );
}
