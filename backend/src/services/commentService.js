import { Comment, Ticket } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { NOTIFICATION_TYPE, ROLES, TICKET_STATUS } from '../utils/constants.js';
import { paginate } from '../utils/query.js';
import { notify } from './notificationService.js';
import { nextDeadline } from './slaService.js';
import {
  assertCanAct,
  assertCanWriteInternalNote,
  assertNotClosed,
  canSeeInternalNotes,
} from './ticketPolicy.js';
import { findVisibleTicket } from './ticketService.js';

const AUTHOR = { path: 'author', select: 'name role' };

export async function listComments(user, ticketId, query) {
  const ticket = await findVisibleTicket(user, ticketId);
  const filter = { ticketId: ticket._id };
  // Customers never receive internal notes, not even their number: the database leaves them out.
  if (!canSeeInternalNotes(user)) filter.isInternal = { $ne: true };

  const comments = Comment.find(filter).sort({ createdAt: 1, _id: 1 }).populate(AUTHOR);
  return paginate(comments, query);
}

// Checks that the ticket was not closed or reassigned since it was read, and records the reply.
// An internal note changes nothing on the ticket, so the customer cannot tell that it exists.
async function recordOnTicket(user, ticket, isInternal) {
  const unchanged = {
    _id: ticket._id,
    assignedTo: ticket.assignedTo,
    status: { $ne: TICKET_STATUS.CLOSED },
  };
  if (isInternal) return Boolean(await Ticket.exists(unchanged));

  const now = new Date();
  const fields = { updatedAt: now };
  if (user.role !== ROLES.CUSTOMER && !ticket.firstRespondedAt) {
    fields.firstRespondedAt = now;
    fields.dueAt = nextDeadline({ ...ticket.toObject(), firstRespondedAt: now });
  }
  return (await Ticket.updateOne(unchanged, { $set: fields })).matchedCount === 1;
}

export async function addComment(user, ticketId, { message, isInternal }) {
  const ticket = await findVisibleTicket(user, ticketId);
  if (isInternal) assertCanWriteInternalNote(user);
  assertCanAct(user, ticket);
  assertNotClosed(ticket);

  if (!(await recordOnTicket(user, ticket, isInternal))) {
    throw new AppError(409, 'TICKET_CHANGED', 'Someone else just changed this ticket. Reload it.');
  }
  const comment = await Comment.create({
    ticketId: ticket._id,
    author: user._id,
    message,
    isInternal,
  });
  await notify({
    type: isInternal ? NOTIFICATION_TYPE.INTERNAL_NOTE : NOTIFICATION_TYPE.REPLY,
    ticket,
    actor: user,
    // The customer is never told about an internal note.
    recipients: isInternal ? [ticket.assignedTo] : [ticket.createdBy, ticket.assignedTo],
  });
  return comment.populate(AUTHOR);
}
