import PageHeader from '../../components/common/PageHeader.jsx';
import TicketListView from '../../components/tickets/TicketListView.jsx';

export default function AllTickets() {
  return (
    <>
      <PageHeader title="All tickets" subtitle="Every request from every customer" />
      <TicketListView emptyMessage="There are no tickets yet." />
    </>
  );
}
