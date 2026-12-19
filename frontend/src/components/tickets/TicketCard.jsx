import { Link } from 'react-router-dom';
import { ticketReference } from '../../utils/format.js';
import TimeAgo from '../common/TimeAgo.jsx';
import PriorityBadge from './PriorityBadge.jsx';
import StatusBadge from './StatusBadge.jsx';

export default function TicketCard({ ticket }) {
  return (
    <Link to={`/tickets/${ticket._id}`} className="ticket-card">
      <span className="ticket-card__meta">
        {ticketReference(ticket._id)} · <TimeAgo value={ticket.createdAt} />
      </span>
      <span className="ticket-card__title">{ticket.title}</span>
      <span className="badge-row">
        <StatusBadge status={ticket.status} />
        <PriorityBadge priority={ticket.priority} />
      </span>
    </Link>
  );
}
