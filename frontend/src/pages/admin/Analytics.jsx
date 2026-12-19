import { CircleCheckBig, Gauge, Hourglass, MessageSquare, ShieldCheck, Ticket } from 'lucide-react';
import { useCallback } from 'react';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import PeriodSelect from '../../components/common/PeriodSelect.jsx';
import AgentPerformance from '../../components/dashboard/AgentPerformance.jsx';
import BarList from '../../components/dashboard/BarList.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import StatusDonut from '../../components/dashboard/StatusDonut.jsx';
import TrendChart from '../../components/dashboard/TrendChart.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { usePeriod } from '../../hooks/usePeriod.js';
import { getAnalytics } from '../../services/insightService.js';
import { formatHours, formatPercent } from '../../utils/format.js';
import { toChartItems } from '../../utils/links.js';

// Categories have no natural order, so the largest comes first.
const largestFirst = (items) => items.toSorted((a, b) => b.count - a.count);

export default function Analytics() {
  const { days, period, setDays } = usePeriod();
  const request = useFetch(
    useCallback(() => getAnalytics(period), [period]),
    { keepPrevious: true },
  );

  return (
    <>
      <PageHeader title="Analytics" subtitle="How quickly and reliably requests are handled">
        <PeriodSelect days={days} onChange={setDays} />
      </PageHeader>
      <AsyncContent request={request}>
        {({ summary, trend, agents, ...charts }) => (
          <div className="stack">
            <section className="card-grid card-grid--thirds" aria-label="Key figures">
              <StatCard
                icon={Ticket}
                label="Created"
                value={summary.created}
                note="Tickets opened in this period"
              />
              <StatCard
                icon={CircleCheckBig}
                tone="success"
                label="Resolved"
                value={summary.resolved}
                note="Tickets resolved in this period"
              />
              <StatCard
                icon={Gauge}
                tone="info"
                label="Resolution rate"
                value={formatPercent(summary.resolutionRate)}
                note="Of the tickets opened in this period"
              />
              <StatCard
                icon={MessageSquare}
                tone="info"
                label="Avg. first response"
                value={formatHours(summary.avgResponseHours)}
                note="From creation to the first staff reply"
              />
              <StatCard
                icon={Hourglass}
                tone="warning"
                label="Avg. resolution"
                value={formatHours(summary.avgResolutionHours)}
                note="From creation to resolved"
              />
              <StatCard
                icon={ShieldCheck}
                tone="success"
                label="Resolved on time"
                value={formatPercent(summary.slaMet)}
                note="Within the resolution target"
              />
            </section>
            <TrendChart title="Created and resolved" days={trend} />
            <div className="panel-grid panel-grid--thirds">
              <StatusDonut
                title="Tickets by status"
                items={toChartItems(charts.byStatus, 'status', period)}
              />
              <BarList
                title="Tickets by priority"
                items={toChartItems(charts.byPriority, 'priority', period)}
              />
              <BarList
                title="Tickets by category"
                items={toChartItems(largestFirst(charts.byCategory), 'category', period)}
              />
            </div>
            <AgentPerformance agents={agents} />
          </div>
        )}
      </AsyncContent>
    </>
  );
}
