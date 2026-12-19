import { Link } from 'react-router-dom';
import { ticketReference } from '../../utils/format.js';
import TimeAgo from '../common/TimeAgo.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';

// data-label supplies the column name on small screens, where rows are shown as cards.
export default function TicketTable({ tickets, showCustomer = true }) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Ticket</th>
            {showCustomer && <th>Customer</th>}
            <th>Status</th>
            <th>Priority</th>
            <th>Assigned to</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket._id}>
              <td data-label="Ticket">
                <Link to={`/tickets/${ticket._id}`} className="table__link">
                  {ticket.title}
                </Link>
                <span className="table__note">
                  {ticketReference(ticket._id)} · {ticket.category}
                </span>
              </td>
              {showCustomer && <td data-label="Customer">{ticket.createdBy.name}</td>}
              <td data-label="Status">
                <StatusBadge status={ticket.status} />
              </td>
              <td data-label="Priority">
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td data-label="Assigned to">{ticket.assignedTo?.name ?? 'Unassigned'}</td>
              <td data-label="Updated">
                <TimeAgo value={ticket.updatedAt} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
