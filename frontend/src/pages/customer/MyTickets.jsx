import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import TicketListView from '../../components/tickets/TicketListView.jsx';

export default function MyTickets() {
  const createLink = (
    <Link to="/tickets/new" className="button button--primary">
      Create ticket
    </Link>
  );

  return (
    <>
      <PageHeader title="My tickets" subtitle="Everything you have asked us about">
        {createLink}
      </PageHeader>
      <TicketListView
        showCustomer={false}
        emptyMessage="You have not created any tickets yet."
        emptyAction={createLink}
      />
    </>
  );
}
