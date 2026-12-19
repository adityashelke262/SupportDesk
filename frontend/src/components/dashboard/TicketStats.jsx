import { Archive, CircleCheck, CircleDot, Clock, Ticket } from 'lucide-react';
import StatCard from './StatCard.jsx';

// The counts every role has. Extra cards can be passed as children.
export default function TicketStats({ counts, totalLabel = 'Total tickets', children }) {
  return (
    <section className="card-grid" aria-label="Ticket statistics">
      <StatCard icon={Ticket} label={totalLabel} value={counts.total} />
      <StatCard icon={CircleDot} label="Open" value={counts.open} />
      <StatCard icon={Clock} label="In progress" value={counts.inProgress} />
      <StatCard icon={CircleCheck} label="Resolved" value={counts.resolved} />
      <StatCard icon={Archive} label="Closed" value={counts.closed} />
      {children}
    </section>
  );
}
