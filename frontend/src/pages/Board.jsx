import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import AsyncContent from '../components/common/AsyncContent.jsx';
import Avatar from '../components/common/Avatar.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import DeadlineBadge from '../components/tickets/DeadlineBadge.jsx';
import PriorityBadge from '../components/tickets/PriorityBadge.jsx';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { listTickets, updateTicket } from '../services/ticketService.js';
import { ROLES, STATUS, STATUSES } from '../utils/constants.js';
import { ticketReference } from '../utils/format.js';
import { ticketsLink } from '../utils/links.js';
import { describeTicketDeadline } from '../utils/sla.js';
import { getTicketPermissions } from '../utils/ticketPermissions.js';

const CARDS_PER_COLUMN = 10;

// Used in class names, which cannot contain spaces.
const STATUS_KEYS = {
  [STATUS.OPEN]: 'open',
  [STATUS.IN_PROGRESS]: 'in-progress',
  [STATUS.RESOLVED]: 'resolved',
  [STATUS.CLOSED]: 'closed',
};

// One request per column, so a long list of closed tickets cannot push out the active ones.
async function loadBoard(params) {
  const lists = await Promise.all(
    STATUSES.map((status) =>
      listTickets({ ...params, status, sort: 'updated', limit: CARDS_PER_COLUMN }),
    ),
  );
  return lists.map(({ items, meta }, i) => ({
    status: STATUSES[i],
    tickets: items,
    total: meta.total,
  }));
}

// Moves a ticket on the screen at once. The server is asked afterwards.
function moveOnScreen(columns, ticket, status) {
  return columns.map((column) => {
    if (column.status === ticket.status) {
      const tickets = column.tickets.filter(({ _id }) => _id !== ticket._id);
      return { ...column, tickets, total: column.total - 1 };
    }
    if (column.status === status) {
      const tickets = [{ ...ticket, status }, ...column.tickets];
      return { ...column, tickets, total: column.total + 1 };
    }
    return column;
  });
}

function Card({ ticket, targets, isDisabled, onMove, onDragStart, onDragEnd }) {
  const canMove = targets.length > 0 && !isDisabled;
  return (
    <li
      className={`board-card${canMove ? ' board-card--movable' : ''}`}
      draggable={canMove}
      onDragStart={(event) => {
        // Firefox starts a drag only when it carries data.
        event.dataTransfer.setData('text/plain', ticket._id);
        event.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
    >
      <span className="ticket-card__meta">
        {ticketReference(ticket._id)} · {ticket.createdBy.name}
      </span>
      {/* Links are draggable by themselves, which would replace the drag of the card. */}
      <Link to={`/tickets/${ticket._id}`} className="ticket-card__title" draggable={false}>
        {ticket.title}
      </Link>
      <span className="badge-row">
        <PriorityBadge priority={ticket.priority} />
        <DeadlineBadge deadline={describeTicketDeadline(ticket)} dueAt={ticket.dueAt} />
      </span>
      <span className="board-card__footer">
        {ticket.assignedTo ? (
          <span className="person">
            <Avatar name={ticket.assignedTo.name} />
            {ticket.assignedTo.name}
          </span>
        ) : (
          <span className="muted">Unassigned</span>
        )}
        {targets.length > 0 && (
          <select
            className="control control--small"
            aria-label={`Move ${ticket.title}`}
            value=""
            disabled={isDisabled}
            onChange={(event) => onMove(event.target.value)}
          >
            <option value="" disabled>
              Move to…
            </option>
            {targets.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        )}
      </span>
    </li>
  );
}

export default function Board() {
  const { user } = useAuth();
  const isAdmin = user.role === ROLES.ADMIN;
  const request = useFetch(
    useCallback(() => loadBoard(isAdmin ? {} : { assignedTo: 'me' }), [isAdmin]),
    { keepPrevious: true },
  );
  const [dragged, setDragged] = useState(null);

  const targetsOf = (ticket) => getTicketPermissions(user, ticket).statuses;
  const { run, error, isPending } = useAction(async (ticket, status) => {
    request.setData((columns) => moveOnScreen(columns, ticket, status));
    try {
      await updateTicket(ticket._id, { status });
    } finally {
      // Shows the new deadline and order, or puts the ticket back after a failure.
      request.refetch();
    }
  });

  function handleDrop(event, status) {
    event.preventDefault();
    if (dragged) run(dragged, status);
    setDragged(null);
  }

  return (
    <>
      <PageHeader
        title="Board"
        subtitle={`${isAdmin ? 'All tickets' : 'Your tickets'} by status. Drag a card, or use its menu, to change the status.`}
      />
      {error && <ErrorMessage message={error.message} />}
      <AsyncContent request={request}>
        {(columns) => (
          <div className="board">
            {columns.map(({ status, tickets, total }) => {
              const isTarget = dragged !== null && targetsOf(dragged).includes(status);
              return (
                <section
                  key={status}
                  className={`board__column board__column--${STATUS_KEYS[status]}${isTarget ? ' board__column--target' : ''}`}
                  aria-label={status}
                  onDragOver={(event) => isTarget && event.preventDefault()}
                  onDrop={(event) => isTarget && handleDrop(event, status)}
                >
                  <h2 className="board__title">
                    {status} <span className="board__count">{total}</span>
                  </h2>
                  <ul className="board__cards">
                    {tickets.map((ticket) => (
                      <Card
                        key={ticket._id}
                        ticket={ticket}
                        targets={targetsOf(ticket)}
                        isDisabled={isPending}
                        onMove={(next) => run(ticket, next)}
                        onDragStart={() => setDragged(ticket)}
                        onDragEnd={() => setDragged(null)}
                      />
                    ))}
                  </ul>
                  {tickets.length === 0 && <p className="board__empty">No tickets</p>}
                  {total > tickets.length && (
                    <Link to={ticketsLink({ status })} className="text-link board__more">
                      View all {total}
                    </Link>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
