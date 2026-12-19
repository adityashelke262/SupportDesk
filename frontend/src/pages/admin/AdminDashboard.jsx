import { Headset, Inbox, Users } from 'lucide-react';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import BarList from '../../components/dashboard/BarList.jsx';
import AgentWorkload from '../../components/dashboard/AgentWorkload.jsx';
import RecentActivity from '../../components/dashboard/RecentActivity.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import TicketStats from '../../components/dashboard/TicketStats.jsx';
import VolumeChart from '../../components/dashboard/VolumeChart.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { getStats } from '../../services/dashboardService.js';

// Categories have no natural order, so the largest comes first.
const largestFirst = (items) => items.toSorted((a, b) => b.count - a.count);

export default function AdminDashboard() {
  const request = useFetch(getStats);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of your support operations" />
      <AsyncContent request={request}>
        {({ tickets, users, unassigned, agentWorkload, recentActivity, ...charts }) => (
          <div className="stack">
            <TicketStats counts={tickets}>
              <StatCard icon={Inbox} label="Unassigned" value={unassigned} />
              <StatCard icon={Users} label="Customers" value={users.customers} />
              <StatCard icon={Headset} label="Agents" value={users.agents} />
            </TicketStats>
            <div className="panel-grid">
              <BarList title="Tickets by status" items={charts.byStatus} filter="status" />
              <BarList title="Tickets by priority" items={charts.byPriority} filter="priority" />
              <BarList
                title="Tickets by category"
                items={largestFirst(charts.byCategory)}
                filter="category"
              />
              <VolumeChart days={charts.volume} />
            </div>
            <div className="panel-grid">
              <AgentWorkload agents={agentWorkload} />
              <RecentActivity entries={recentActivity} />
            </div>
          </div>
        )}
      </AsyncContent>
    </>
  );
}
