import { Link } from 'react-router-dom';
import { STATUS } from '../../utils/constants.js';
import { ticketReference } from '../../utils/format.js';
import { describeTicketDeadline } from '../../utils/sla.js';
import Avatar from '../common/Avatar.jsx';
import TimeAgo from '../common/TimeAgo.jsx';
import DeadlineBadge from './DeadlineBadge.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import QuickAssign from './QuickAssign.jsx';
import StatusBadge from './StatusBadge.jsx';

function Assignee({ ticket, agents, onAssigned }) {
  if (ticket.assignedTo) {
    return (
      <span className="person">
        <Avatar name={ticket.assignedTo.name} />
        {ticket.assignedTo.name}
      </span>
    );
  }
  if (agents && ticket.status !== STATUS.CLOSED) {
    return <QuickAssign ticket={ticket} agents={agents} onAssigned={onAssigned} />;
  }
  return <span className="muted">Unassigned</span>;
}

// data-label supplies the column name on small screens, where rows are shown as cards.
// `agents` is given only to administrators, who can then assign from the list.
export default function TicketTable({ tickets, isStaff, agents, onAssigned, isPlain = false }) {
  return (
    <div className={`table-wrapper${isPlain ? ' table-wrapper--plain' : ''}`}>
      <table className="table">
        <thead>
          <tr>
            <th>Ticket</th>
            {isStaff && <th>Customer</th>}
            <th>Status</th>
            <th>Priority</th>
            <th>Assigned to</th>
            {isStaff && <th>Deadline</th>}
            {!isPlain && <th>Updated</th>}
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket._id}>
              <td data-label="Ticket" className="table__main">
                <Link to={`/tickets/${ticket._id}`} className="table__link">
                  {ticket.title}
                </Link>
                <span className="table__note">
                  {ticketReference(ticket._id)} · {ticket.category}
                </span>
              </td>
              {isStaff && <td data-label="Customer">{ticket.createdBy.name}</td>}
              <td data-label="Status">
                <StatusBadge status={ticket.status} />
              </td>
              <td data-label="Priority">
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td data-label="Assigned to">
                <Assignee ticket={ticket} agents={agents} onAssigned={onAssigned} />
              </td>
              {isStaff && (
                <td data-label="Deadline">
                  <DeadlineBadge deadline={describeTicketDeadline(ticket)} dueAt={ticket.dueAt} />
                </td>
              )}
              {!isPlain && (
                <td data-label="Updated" className="table__time">
                  <TimeAgo value={ticket.updatedAt} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
