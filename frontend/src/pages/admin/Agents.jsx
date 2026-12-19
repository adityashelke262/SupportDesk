import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import AsyncContent from '../../components/common/AsyncContent.jsx';
import Avatar from '../../components/common/Avatar.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import PeriodSelect from '../../components/common/PeriodSelect.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { usePeriod } from '../../hooks/usePeriod.js';
import { getAnalytics } from '../../services/insightService.js';
import { formatHours, formatPercent } from '../../utils/format.js';
import { ticketsLink } from '../../utils/links.js';

function AgentCard({ agent, busiest }) {
  const { _id, name, isActive, active, overdue, resolved, avgResolutionHours, slaMet } = agent;
  return (
    <li className="panel agent-card">
      <div className="agent-card__header">
        <Avatar name={name} />
        <h2 className="panel__title">{name}</h2>
        <span className={`badge badge--${isActive ? 'success' : 'neutral'}`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
      <div>
        <p className="agent-card__load">
          <strong>{active}</strong> active {active === 1 ? 'ticket' : 'tickets'}
          {overdue > 0 && <span className="badge badge--danger">{overdue} overdue</span>}
        </p>
        <div className="meter" aria-hidden="true">
          <span className="meter__fill" style={{ width: `${(active / busiest) * 100}%` }} />
        </div>
      </div>
      <dl className="agent-card__figures">
        <div>
          <dt>Resolved</dt>
          <dd>{resolved}</dd>
        </div>
        <div>
          <dt>Avg. resolution</dt>
          <dd>{formatHours(avgResolutionHours)}</dd>
        </div>
        <div>
          <dt>On time</dt>
          <dd>{formatPercent(slaMet)}</dd>
        </div>
      </dl>
      <Link
        to={ticketsLink({ assignedTo: _id, queue: 'active' })}
        className="button button--secondary"
      >
        View active tickets
      </Link>
    </li>
  );
}

export default function Agents() {
  const { days, period, setDays } = usePeriod();
  const request = useFetch(
    useCallback(() => getAnalytics(period), [period]),
    { keepPrevious: true },
  );

  return (
    <>
      <PageHeader title="Agents" subtitle="Current workload, and results in the chosen period">
        <PeriodSelect days={days} onChange={setDays} />
      </PageHeader>
      <AsyncContent request={request}>
        {({ agents }) => {
          if (agents.length === 0) {
            return <EmptyState message="There are no support agents yet." />;
          }
          const busiest = Math.max(1, ...agents.map(({ active }) => active));
          return (
            <ul className="agent-grid">
              {agents.map((agent) => (
                <AgentCard key={agent._id} agent={agent} busiest={busiest} />
              ))}
            </ul>
          );
        }}
      </AsyncContent>
    </>
  );
}
