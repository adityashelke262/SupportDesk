import PageHeader from '../../components/common/PageHeader.jsx';
import TicketListView from '../../components/tickets/TicketListView.jsx';

const PARAMS = { assignedTo: 'me' };

export default function AssignedTickets() {
  return (
    <>
      <PageHeader title="Assigned tickets" subtitle="Tickets you are responsible for" />
      <TicketListView fixedParams={PARAMS} emptyMessage="No tickets are assigned to you." />
    </>
  );
}
