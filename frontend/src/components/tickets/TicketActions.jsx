import { useState } from 'react';
import { useAction } from '../../hooks/useAction.js';
import { assignTicket, deleteTicket, updateTicket } from '../../services/ticketService.js';
import { PRIORITIES, STATUS } from '../../utils/constants.js';
import Button from '../common/Button.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import FormField from '../common/FormField.jsx';
import Panel from '../common/Panel.jsx';
import AssigneeSelect from './AssigneeSelect.jsx';

function statusLabel(current, next) {
  if (next === STATUS.IN_PROGRESS) return 'Start work';
  if (next === STATUS.RESOLVED) return 'Mark as resolved';
  if (next === STATUS.CLOSED) return 'Close ticket';
  return current === STATUS.IN_PROGRESS ? 'Move back to open' : 'Reopen ticket';
}

// Every change returns the updated ticket, which replaces the one on the page.
export default function TicketActions({ ticket, permissions, onUpdated, onDeleted, onReload }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { statuses, canAssign, canChangePriority, canDelete } = permissions;
  const { run, error, isPending } = useAction(async (change) => onUpdated(await change()));

  if (!statuses.length && !canAssign && !canChangePriority && !canDelete) return null;

  return (
    <Panel title="Actions">
      <div className="action-list">
        {error && (
          <ErrorMessage
            message={error.message}
            onRetry={error.code === 'TICKET_CHANGED' ? onReload : undefined}
          />
        )}
        {statuses.map((status, index) => (
          <Button
            key={status}
            variant={index === 0 ? 'primary' : 'secondary'}
            disabled={isPending}
            onClick={() => run(() => updateTicket(ticket._id, { status }))}
          >
            {statusLabel(ticket.status, status)}
          </Button>
        ))}
        {canAssign && (
          <AssigneeSelect
            assignedTo={ticket.assignedTo}
            disabled={isPending}
            onAssign={(agentId) => run(() => assignTicket(ticket._id, agentId))}
          />
        )}
        {canChangePriority && (
          <FormField
            label="Priority"
            as="select"
            value={ticket.priority}
            disabled={isPending}
            onChange={({ target }) => run(() => updateTicket(ticket._id, { priority: target.value }))}
          >
            {PRIORITIES.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </FormField>
        )}
        {canDelete && (
          <Button variant="danger-outline" onClick={() => setIsDeleting(true)}>
            Delete ticket
          </Button>
        )}
      </div>
      {isDeleting && (
        <ConfirmModal
          title="Delete this ticket?"
          message="The ticket and its whole conversation will be removed permanently."
          confirmLabel="Delete ticket"
          onConfirm={async () => {
            await deleteTicket(ticket._id);
            onDeleted();
          }}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </Panel>
  );
}
