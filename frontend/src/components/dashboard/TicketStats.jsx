import { Archive, CircleCheck, CircleDot, Clock, Ticket } from 'lucide-react';
import StatCard from './StatCard.jsx';

// The counts of customers and agents. Agents pass two more cards as children,
// which replace the closed tickets they can no longer work on.
export default function TicketStats({ counts, totalLabel = 'Total tickets', children }) {
  const link = (status) => `/tickets?${new URLSearchParams({ status })}`;
  return (
    <section className="card-grid" aria-label="Ticket statistics">
      <StatCard icon={Ticket} label={totalLabel} value={counts.total} to="/tickets" />
      {children}
      <StatCard icon={CircleDot} label="Open" value={counts.open} tone="info" to={link('Open')} />
      <StatCard
        icon={Clock}
        label="In progress"
        value={counts.inProgress}
        tone="warning"
        to={link('In Progress')}
      />
      <StatCard
        icon={CircleCheck}
        label="Resolved"
        value={counts.resolved}
        tone="success"
        to={link('Resolved')}
      />
      {!children && (
        <StatCard
          icon={Archive}
          label="Closed"
          value={counts.closed}
          tone="neutral"
          to={link('Closed')}
        />
      )}
    </section>
  );
}
