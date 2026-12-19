import { Link } from 'react-router-dom';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import Panel from '../../components/common/Panel.jsx';
import TicketStats from '../../components/dashboard/TicketStats.jsx';
import TicketCard from '../../components/tickets/TicketCard.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useFetch } from '../../hooks/useFetch.js';
import { getStats } from '../../services/dashboardService.js';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const request = useFetch(getStats);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your support requests at a glance" />
      <section className="hero">
        <div>
          <h2>Hello {user.name.split(' ')[0]}, how can we help?</h2>
          <p>Describe the problem once. You can follow every step and reply here.</p>
        </div>
        <Link to="/tickets/new" className="button button--on-hero">
          Create ticket
        </Link>
      </section>
      <AsyncContent request={request}>
        {({ tickets, recentTickets }) => (
          <div className="stack">
            <TicketStats counts={tickets} />
            <Panel title="Recent tickets">
              {recentTickets.length === 0 && (
                <EmptyState message="You have not created any tickets yet." />
              )}
              <div className="ticket-card-list">
                {recentTickets.map((ticket) => (
                  <TicketCard key={ticket._id} ticket={ticket} />
                ))}
              </div>
            </Panel>
          </div>
        )}
      </AsyncContent>
    </>
  );
}
