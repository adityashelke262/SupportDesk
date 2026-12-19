import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AsyncContent from '../components/common/AsyncContent.jsx';
import Avatar from '../components/common/Avatar.jsx';
import Button from '../components/common/Button.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Panel from '../components/common/Panel.jsx';
import ActivityHistory from '../components/tickets/ActivityHistory.jsx';
import CommentSection from '../components/tickets/CommentSection.jsx';
import PriorityBadge from '../components/tickets/PriorityBadge.jsx';
import SlaPanel from '../components/tickets/SlaPanel.jsx';
import StatusBadge from '../components/tickets/StatusBadge.jsx';
import TicketActions from '../components/tickets/TicketActions.jsx';
import TicketForm from '../components/tickets/TicketForm.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { getTicket, updateTicket } from '../services/ticketService.js';
import { ROLES } from '../utils/constants.js';
import { formatDateTime, ticketReference } from '../utils/format.js';
import { getTicketPermissions } from '../utils/ticketPermissions.js';
import NotFound from './NotFound.jsx';

function CustomerPanel({ customer }) {
  return (
    <Panel title="Customer">
      <div className="person">
        <Avatar name={customer.name} />
        <div>
          <p>{customer.name}</p>
          {customer.email && (
            <a href={`mailto:${customer.email}`} className="table__note text-link">
              {customer.email}
            </a>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Properties({ ticket }) {
  return (
    <Panel title="Details">
      <dl className="properties">
        <dt>Reference</dt>
        <dd>{ticketReference(ticket._id)}</dd>
        <dt>Assigned to</dt>
        <dd>{ticket.assignedTo?.name ?? 'Unassigned'}</dd>
        <dt>Category</dt>
        <dd>{ticket.category}</dd>
        <dt>Created</dt>
        <dd>{formatDateTime(ticket.createdAt)}</dd>
        <dt>Updated</dt>
        <dd>{formatDateTime(ticket.updatedAt)}</dd>
        {ticket.resolvedAt && (
          <>
            <dt>Resolved</dt>
            <dd>{formatDateTime(ticket.resolvedAt)}</dd>
          </>
        )}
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
  const isStaff = user.role !== ROLES.CUSTOMER;
  // keepPrevious leaves a half-written reply in place while the ticket is read again.
  const request = useFetch(
    useCallback(() => getTicket(id), [id]),
    { keepPrevious: true },
  );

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
            {/* The key discards edits and replies meant for another ticket. */}
            <div
              key={ticket._id}
              className={`ticket-layout${isStaff ? ' ticket-layout--staff' : ''}`}
            >
              <div className="stack ticket-layout__main">
                <Description
                  ticket={ticket}
                  canEdit={permissions.canEditDetails}
                  onUpdated={request.setData}
                />
                <CommentSection
                  ticketId={ticket._id}
                  canReply={permissions.canReply}
                  canWriteNotes={permissions.canWriteNotes}
                  onReplied={request.refetch}
                />
                <ActivityHistory entries={ticket.activityHistory} />
              </div>
              <div className="stack ticket-layout__side">
                <TicketActions
                  ticket={ticket}
                  permissions={permissions}
                  onUpdated={request.setData}
                  onDeleted={() => navigate('/tickets', { replace: true })}
                  onReload={request.refetch}
                />
                {isStaff && <SlaPanel ticket={ticket} />}
                {!isStaff && <Properties ticket={ticket} />}
              </div>
              {isStaff && (
                <div className="stack ticket-layout__info">
                  <Properties ticket={ticket} />
                  <CustomerPanel customer={ticket.createdBy} />
                </div>
              )}
            </div>
          </>
        );
      }}
    </AsyncContent>
  );
}
