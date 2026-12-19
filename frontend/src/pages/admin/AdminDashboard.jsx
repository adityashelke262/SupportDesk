import { CircleCheckBig, Inbox, Ticket, TriangleAlert } from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import PeriodSelect from '../../components/common/PeriodSelect.jsx';
import AgentPerformance from '../../components/dashboard/AgentPerformance.jsx';
import AttentionTickets from '../../components/dashboard/AttentionTickets.jsx';
import BarList from '../../components/dashboard/BarList.jsx';
import Change from '../../components/dashboard/Change.jsx';
import RecentActivity from '../../components/dashboard/RecentActivity.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import StatusDonut from '../../components/dashboard/StatusDonut.jsx';
import TrendChart from '../../components/dashboard/TrendChart.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { usePeriod } from '../../hooks/usePeriod.js';
import { getAnalytics, listActivity } from '../../services/insightService.js';
import { listTickets } from '../../services/ticketService.js';
import { growth, pointChange } from '../../utils/compare.js';
import { formatPercent } from '../../utils/format.js';
import { ticketsLink, toChartItems } from '../../utils/links.js';
import { toPeriodText } from '../../utils/period.js';

const loadAttention = () => listTickets({ queue: 'active', sort: 'due', limit: 6 });
const loadActivity = () => listActivity({ limit: 6 });

function KeyFigures({ data: { summary, previous, now }, days, period }) {
  return (
    <section className="card-grid" aria-label="Key figures">
      <StatCard
        icon={Ticket}
        label="Total tickets"
        value={summary.created}
        note={<Change value={growth(summary.created, previous.created)} unit="%" days={days} />}
        to={ticketsLink({ created: toPeriodText(period) })}
      />
      <StatCard
        icon={Inbox}
        tone="warning"
        label="Unassigned"
        value={now.unassigned}
        note="Waiting right now"
        to="/unassigned"
      />
      <StatCard
        icon={TriangleAlert}
        tone="danger"
        label="Overdue"
        value={now.overdue}
        note="Past their deadline right now"
        to="/tickets?queue=overdue"
      />
      <StatCard
        icon={CircleCheckBig}
        tone="success"
        label="Resolution rate"
        value={formatPercent(summary.resolutionRate)}
        note={
          <Change
            value={pointChange(summary.resolutionRate, previous.resolutionRate)}
            unit=" pts"
            days={days}
            isGoodWhenUp
          />
        }
      />
    </section>
  );
}

export default function AdminDashboard() {
  const { days, period, setDays } = usePeriod();
  const analytics = useFetch(
    useCallback(() => getAnalytics(period), [period]),
    { keepPrevious: true },
  );
  const activity = useFetch(loadActivity, { keepPrevious: true });

  function refresh() {
    analytics.refetch();
    activity.refetch();
  }

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of your support operations">
        <PeriodSelect days={days} onChange={setDays} />
      </PageHeader>
      <div className="stack">
        <AsyncContent request={analytics}>
          {(data) => (
            <div className="stack">
              <KeyFigures data={data} days={days} period={period} />
              <div className="panel-grid panel-grid--wide-first">
                <TrendChart title="Created and resolved" days={data.trend} />
                <StatusDonut
                  title="Tickets by status"
                  items={toChartItems(data.byStatus, 'status', period)}
                />
              </div>
            </div>
          )}
        </AsyncContent>
        <AttentionTickets
          title="Tickets needing attention"
          fetcher={loadAttention}
          onChanged={refresh}
          action={
            <Link to="/tickets?sort=due" className="text-link">
              View all
            </Link>
          }
        />
        <div className="panel-grid panel-grid--wide-first">
          <AsyncContent request={analytics}>
            {(data) => (
              <div className="stack">
                <AgentPerformance agents={data.agents} />
                <div className="panel-grid panel-grid--thirds">
                  <BarList
                    title="Tickets by priority"
                    items={toChartItems(data.byPriority, 'priority', period)}
                  />
                  <BarList
                    title="Active tickets per agent"
                    emptyMessage="There are no support agents yet."
                    items={data.agents.map(({ _id, name, active }) => ({
                      label: name,
                      count: active,
                      to: ticketsLink({ assignedTo: _id, queue: 'active' }),
                    }))}
                  />
                </div>
              </div>
            )}
          </AsyncContent>
          <AsyncContent request={activity}>
            {({ items }) => (
              <RecentActivity
                entries={items}
                action={
                  <Link to="/activity" className="text-link">
                    View all
                  </Link>
                }
              />
            )}
          </AsyncContent>
        </div>
      </div>
    </>
  );
}
