import { Database, Server } from 'lucide-react';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Loading from '../components/common/Loading.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { getHealth } from '../services/healthService.js';

// Proves the whole chain works: React, proxy, Express and MongoDB.
// The role dashboards replace this page as the landing page in Phase 4.
export default function SystemStatus() {
  const { data, error, isLoading, refetch } = useFetch(getHealth);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live status of the SupportDesk services" />
      {isLoading && <Loading label="Checking services" />}
      {error && <ErrorMessage message={error.message} onRetry={refetch} />}
      {data && (
        <section className="card-grid" aria-label="Service status">
          <StatCard icon={Server} label="API" value={data.api === 'up' ? 'Up' : data.api} />
          <StatCard
            icon={Database}
            label="Database"
            value={data.database === 'connected' ? 'Connected' : data.database}
          />
        </section>
      )}
    </>
  );
}
