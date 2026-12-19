import { AppError } from '../utils/AppError.js';
import { ROLES, TICKET_STATUS } from '../utils/constants.js';

// Every rule about who may do what to a ticket lives in this file.

const { OPEN, IN_PROGRESS, RESOLVED, CLOSED } = TICKET_STATUS;
const REOPEN_WINDOW_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;
const DETAIL_FIELDS = ['title', 'description', 'category'];

const TRANSITIONS = {
  [OPEN]: [IN_PROGRESS],
  [IN_PROGRESS]: [OPEN, RESOLVED],
  [RESOLVED]: [CLOSED, OPEN],
  [CLOSED]: [OPEN],
};

const forbidden = (message) => new AppError(403, 'FORBIDDEN', message);
const conflict = (code, message) => new AppError(409, code, message);

// Added to every ticket query, so tickets outside it behave as if they do not exist.
export function visibleTo(user) {
  if (user.role === ROLES.ADMIN) return {};
  if (user.role === ROLES.AGENT) return { assignedTo: { $in: [user._id, null] } };
  return { createdBy: user._id };
}

// Agents can read unassigned tickets but only act on their own.
export function assertCanAct(user, ticket) {
  if (user.role === ROLES.AGENT && !ticket.assignedTo?.equals(user._id)) {
    throw forbidden('This ticket is not assigned to you');
  }
}

// Internal notes exist for staff. Customers can neither write nor read them.
export const canSeeInternalNotes = (user) => user.role !== ROLES.CUSTOMER;

export function assertCanWriteInternalNote(user) {
  if (!canSeeInternalNotes(user)) throw forbidden('Only support staff can write internal notes');
}

export function assertNotClosed(ticket) {
  if (ticket.status === CLOSED) {
    throw conflict('TICKET_CLOSED', 'This ticket is closed. Reopen it to make changes.');
  }
}

function assertCanEditDetails(user, ticket) {
  if (user.role === ROLES.AGENT) throw forbidden('Agents cannot edit the ticket details');
  if (user.role === ROLES.CUSTOMER && ticket.status !== OPEN) {
    throw conflict('TICKET_NOT_OPEN', 'You can only edit a ticket while it is open');
  }
}

function assertCanChangeStatus(user, ticket, next) {
  if (!TRANSITIONS[ticket.status].includes(next)) {
    throw conflict('INVALID_TRANSITION', `A ticket cannot go from ${ticket.status} to ${next}`);
  }
  if (ticket.status === CLOSED && user.role !== ROLES.ADMIN) {
    throw forbidden('Only an administrator can reopen a closed ticket');
  }
  if (user.role !== ROLES.CUSTOMER) return;

  if (ticket.status !== RESOLVED || next !== OPEN) {
    throw forbidden('Customers can only reopen resolved tickets');
  }
  if (Date.now() - ticket.resolvedAt > REOPEN_WINDOW_DAYS * DAY) {
    throw conflict(
      'REOPEN_WINDOW_EXPIRED',
      `Tickets can be reopened for ${REOPEN_WINDOW_DAYS} days. Please create a new ticket.`,
    );
  }
}

export function assertCanUpdate(user, ticket, changes) {
  assertCanAct(user, ticket);

  const { status, ...otherChanges } = changes;
  if (Object.keys(otherChanges).length > 0) assertNotClosed(ticket);
  if (DETAIL_FIELDS.some((field) => field in changes)) assertCanEditDetails(user, ticket);
  if ('priority' in changes && user.role === ROLES.CUSTOMER) {
    throw forbidden('Only support staff can change the priority');
  }
  if (status) assertCanChangeStatus(user, ticket, status);
}
