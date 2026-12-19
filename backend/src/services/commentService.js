import { Comment, Ticket } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { TICKET_STATUS } from '../utils/constants.js';
import { paginate } from '../utils/query.js';
import { assertCanAct, assertNotClosed } from './ticketPolicy.js';
import { findVisibleTicket } from './ticketService.js';

const AUTHOR = { path: 'author', select: 'name role' };

export async function listComments(user, ticketId, query) {
  const ticket = await findVisibleTicket(user, ticketId);
  const comments = Comment.find({ ticketId: ticket._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate(AUTHOR);
  return paginate(comments, query);
}

export async function addComment(user, ticketId, message) {
  const ticket = await findVisibleTicket(user, ticketId);
  assertCanAct(user, ticket);
  assertNotClosed(ticket);

  // Marks the ticket as updated, and catches it being closed or reassigned since the checks above.
  const touched = await Ticket.updateOne(
    { _id: ticket._id, assignedTo: ticket.assignedTo, status: { $ne: TICKET_STATUS.CLOSED } },
    { $set: { updatedAt: new Date() } },
  );
  if (touched.matchedCount === 0) {
    throw new AppError(409, 'TICKET_CHANGED', 'Someone else just changed this ticket. Reload it.');
  }

  const comment = await Comment.create({ ticketId: ticket._id, author: user._id, message });
  return comment.populate(AUTHOR);
}
