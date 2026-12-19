import { ROLES, STATUS } from './constants.js';

const REOPEN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const TRANSITIONS = {
  [STATUS.OPEN]: [STATUS.IN_PROGRESS],
  [STATUS.IN_PROGRESS]: [STATUS.RESOLVED, STATUS.OPEN],
  [STATUS.RESOLVED]: [STATUS.CLOSED, STATUS.OPEN],
  [STATUS.CLOSED]: [STATUS.OPEN],
};

function nextStatuses(user, ticket, isWorking) {
  if (user.role === ROLES.CUSTOMER) {
    const isRecent = Date.now() - new Date(ticket.resolvedAt) <= REOPEN_WINDOW_MS;
    return ticket.status === STATUS.RESOLVED && isRecent ? [STATUS.OPEN] : [];
  }
  if (!isWorking) return [];
  if (ticket.status === STATUS.CLOSED && user.role !== ROLES.ADMIN) return [];
  return TRANSITIONS[ticket.status];
}

// Decides which controls to show. The real enforcement is ticketPolicy.js on the backend.
export function getTicketPermissions(user, ticket) {
  const isAdmin = user.role === ROLES.ADMIN;
  const isCustomer = user.role === ROLES.CUSTOMER;
  const isWorking = isAdmin || (!isCustomer && ticket.assignedTo?._id === user._id);
  const isClosed = ticket.status === STATUS.CLOSED;

  return {
    statuses: nextStatuses(user, ticket, isWorking),
    canReply: !isClosed && (isCustomer || isWorking),
    canWriteNotes: !isClosed && !isCustomer && isWorking,
    canEditDetails: isAdmin ? !isClosed : isCustomer && ticket.status === STATUS.OPEN,
    canChangePriority: isWorking && !isClosed,
    canAssign: isAdmin && !isClosed,
    canDelete: isAdmin,
  };
}
