import PageHeader from '../../components/common/PageHeader.jsx';
import TicketListView from '../../components/tickets/TicketListView.jsx';

const PARAMS = { assignedTo: 'unassigned' };

export default function UnassignedTickets() {
  return (
    <>
      <PageHeader
        title="Unassigned tickets"
        subtitle="Waiting for an administrator to assign them. You can read but not change them."
      />
      <TicketListView fixedParams={PARAMS} emptyMessage="Every ticket has an agent." />
    </>
  );
}
