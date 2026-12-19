import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AsyncContent from '../components/common/AsyncContent.jsx';
import Button from '../components/common/Button.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Panel from '../components/common/Panel.jsx';
import ActivityHistory from '../components/tickets/ActivityHistory.jsx';
import CommentSection from '../components/tickets/CommentSection.jsx';
import PriorityBadge from '../components/tickets/PriorityBadge.jsx';
import StatusBadge from '../components/tickets/StatusBadge.jsx';
import TicketActions from '../components/tickets/TicketActions.jsx';
import TicketForm from '../components/tickets/TicketForm.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { getTicket, updateTicket } from '../services/ticketService.js';
import { formatDateTime, ticketReference } from '../utils/format.js';
import { getTicketPermissions } from '../utils/ticketPermissions.js';
import NotFound from './NotFound.jsx';

function Properties({ ticket }) {
  return (
    <Panel title="Details">
      <dl className="properties">
        <dt>Customer</dt>
        <dd>{ticket.createdBy.name}</dd>
        <dt>Assigned to</dt>
        <dd>{ticket.assignedTo?.name ?? 'Unassigned'}</dd>
        <dt>Category</dt>
        <dd>{ticket.category}</dd>
        <dt>Created</dt>
        <dd>{formatDateTime(ticket.createdAt)}</dd>
      </dl>
    </Panel>
  );
}

function Description({ ticket, canEdit, onUpdated }) {
  const [isEditing, setIsEditing] = useState(false);

  async function save(values) {
    onUpdated(await updateTicket(ticket._id, values));
    setIsEditing(false);
  }

  if (isEditing && canEdit) {
    return (
      <Panel title="Edit ticket">
        <TicketForm
          ticket={ticket}
          submitLabel="Save changes"
          onSubmit={save}
          onCancel={() => setIsEditing(false)}
        />
      </Panel>
    );
  }
  return (
    <Panel title="Description">
      <p className="prose">{ticket.description}</p>
      {canEdit && (
        <div className="form__actions">
          <Button variant="secondary" onClick={() => setIsEditing(true)}>
            Edit
          </Button>
        </div>
      )}
    </Panel>
  );
}

export default function TicketDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const request = useFetch(useCallback(() => getTicket(id), [id]));

  // 400 means the address is not a valid id, which is the same thing to a visitor.
  if ([400, 404].includes(request.error?.status)) {
    return (
      <NotFound
        title="Ticket not found"
        message="It may have been deleted, or you may not have access to it."
      />
    );
  }

  return (
    <AsyncContent request={request}>
      {(ticket) => {
        const permissions = getTicketPermissions(user, ticket);
        return (
          <>
            <PageHeader title={ticket.title} subtitle={ticketReference(ticket._id)}>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </PageHeader>
            <div className="ticket-layout">
              <div className="stack">
                <Description
                  ticket={ticket}
                  canEdit={permissions.canEditDetails}
                  onUpdated={request.setData}
                />
                <CommentSection ticketId={ticket._id} canReply={permissions.canReply} />
              </div>
              <div className="stack">
                <TicketActions
                  ticket={ticket}
                  permissions={permissions}
                  onUpdated={request.setData}
                  onDeleted={() => navigate('/tickets', { replace: true })}
                  onReload={request.refetch}
                />
                <Properties ticket={ticket} />
                <ActivityHistory entries={ticket.activityHistory} />
              </div>
            </div>
          </>
        );
      }}
    </AsyncContent>
  );
}
