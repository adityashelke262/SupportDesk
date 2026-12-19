import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Panel from '../../components/common/Panel.jsx';
import TicketForm from '../../components/tickets/TicketForm.jsx';
import { createTicket } from '../../services/ticketService.js';

export default function CreateTicket() {
  const navigate = useNavigate();

  async function handleCreate(values) {
    const ticket = await createTicket(values);
    navigate(`/tickets/${ticket._id}`, { replace: true });
  }

  return (
    <>
      <PageHeader title="Create ticket" subtitle="Tell us what is going wrong" />
      <div className="narrow">
        <Panel title="Your request">
          <TicketForm submitLabel="Create ticket" onSubmit={handleCreate} />
        </Panel>
      </div>
    </>
  );
}
