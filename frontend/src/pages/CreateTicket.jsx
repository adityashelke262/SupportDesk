import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Panel from '../components/common/Panel.jsx';
import TicketForm from '../components/tickets/TicketForm.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { createTicket } from '../services/ticketService.js';
import { ROLES } from '../utils/constants.js';

export default function CreateTicket() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isStaff = user.role !== ROLES.CUSTOMER;

  async function handleCreate(values) {
    const ticket = await createTicket(values);
    navigate(`/tickets/${ticket._id}`, { replace: true });
  }

  return (
    <>
      <PageHeader
        title="Create ticket"
        subtitle={isStaff ? 'Record a request for a customer' : 'Tell us what is going wrong'}
      />
      <div className="narrow">
        <Panel title={isStaff ? 'Request details' : 'Your request'}>
          <TicketForm needsCustomer={isStaff} submitLabel="Create ticket" onSubmit={handleCreate} />
        </Panel>
      </div>
    </>
  );
}
