import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import TicketListView from '../../components/tickets/TicketListView.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { listActiveAgents } from '../../services/userService.js';

export default function AllTickets() {
  const agents = useFetch(listActiveAgents);
  const assigneeFilter = {
    name: 'assignedTo',
    label: 'Assigned to',
    all: 'Anyone',
    options: [
      { value: 'unassigned', label: 'Unassigned' },
      ...(agents.data ?? []).map(({ _id, name }) => ({ value: _id, label: name })),
    ],
  };

  return (
    <>
      <PageHeader title="All tickets" subtitle="Every request from every customer" />
      {agents.error && <ErrorMessage message={agents.error.message} onRetry={agents.refetch} />}
      <TicketListView extraFilters={[assigneeFilter]} emptyMessage="There are no tickets yet." />
    </>
  );
}
