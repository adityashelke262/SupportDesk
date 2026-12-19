import { Inbox, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import AttentionTickets from '../../components/dashboard/AttentionTickets.jsx';
import RecentActivity from '../../components/dashboard/RecentActivity.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import TicketStats from '../../components/dashboard/TicketStats.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { getStats } from '../../services/dashboardService.js';
import { listTickets } from '../../services/ticketService.js';

const loadNext = () => listTickets({ assignedTo: 'me', queue: 'active', sort: 'due', limit: 6 });

export default function AgentDashboard() {
  const request = useFetch(getStats);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your current workload" />
      <AsyncContent request={request}>
        {({ tickets, unassigned, overdue, recentActivity }) => (
          <div className="stack">
            <TicketStats counts={tickets} totalLabel="Assigned to you">
              <StatCard
                icon={TriangleAlert}
                tone="danger"
                label="Overdue"
                value={overdue}
                to="/tickets?queue=overdue"
              />
              <StatCard
                icon={Inbox}
                tone="warning"
                label="Unassigned"
                value={unassigned}
                to="/unassigned"
              />
            </TicketStats>
            <AttentionTickets
              title="Your next deadlines"
              fetcher={loadNext}
              action={
                <Link to="/tickets?sort=due" className="text-link">
                  View all
                </Link>
              }
            />
            <RecentActivity entries={recentActivity} />
          </div>
        )}
      </AsyncContent>
    </>
  );
}
