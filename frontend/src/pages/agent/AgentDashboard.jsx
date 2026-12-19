import { Inbox } from 'lucide-react';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import RecentActivity from '../../components/dashboard/RecentActivity.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import TicketStats from '../../components/dashboard/TicketStats.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { getStats } from '../../services/dashboardService.js';

export default function AgentDashboard() {
  const request = useFetch(getStats);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your current workload" />
      <AsyncContent request={request}>
        {({ tickets, unassigned, recentActivity }) => (
          <div className="stack">
            <TicketStats counts={tickets} totalLabel="Assigned to you">
              <StatCard icon={Inbox} label="Unassigned" value={unassigned} />
            </TicketStats>
            <RecentActivity entries={recentActivity} />
          </div>
        )}
      </AsyncContent>
    </>
  );
}
