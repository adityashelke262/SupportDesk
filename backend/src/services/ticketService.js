import { Comment, Ticket, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ACTIVITY_ACTION, ROLES, TICKET_STATUS } from '../utils/constants.js';
import { containsText, paginate } from '../utils/query.js';
import { assertCanUpdate, assertNotClosed, visibleTo } from './ticketPolicy.js';

// _id breaks ties, so a ticket never appears on two pages.
const SORT = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

const PEOPLE = [
  { path: 'createdBy', select: 'name email' },
  { path: 'assignedTo', select: 'name' },
];
const PEOPLE_AND_HISTORY = [
  ...PEOPLE,
  { path: 'activityHistory.actor', select: 'name role' },
  { path: 'activityHistory.assignee', select: 'name' },
];

// Returns 404 for tickets the user may not see, so their existence is not revealed.
export async function findVisibleTicket(user, id) {
  const ticket = await Ticket.findOne({ _id: id, ...visibleTo(user) });
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
  return ticket;
}

// Saves only if the ticket is unchanged since it was read and checked.
async function saveChanges(ticket, fields, activity) {
  const updated = await Ticket.findOneAndUpdate(
    {
      _id: ticket._id,
      status: ticket.status,
      assignedTo: ticket.assignedTo,
      updatedAt: ticket.updatedAt,
    },
    { $set: fields, $push: { activityHistory: { $each: activity } } },
    { returnDocument: 'after', runValidators: true },
  ).populate(PEOPLE_AND_HISTORY);

  if (!updated) {
    throw new AppError(409, 'TICKET_CHANGED', 'Someone else just changed this ticket. Reload it.');
  }
  return updated;
}

// Matches the title, the description or the short reference shown in the interface (#0F09A1).
function matchesSearch(search) {
  const text = containsText(search);
  const matches = [{ title: text }, { description: text }];
  const reference = /^#?([a-f\d]{6})$/i.exec(search)?.[1].toLowerCase();
  if (reference) {
    const id = { $toString: '$_id' };
    matches.push({ $expr: { $regexMatch: { input: id, regex: `${reference}$` } } });
  }
  return { $or: matches };
}

export function listTickets(user, query) {
  const { search, status, priority, category, assignedTo, sort, page, limit } = query;
  // $and keeps the visibility rule separate, so a filter can narrow it but never replace it.
  const conditions = [visibleTo(user)];

  if (status) conditions.push({ status });
  if (priority) conditions.push({ priority });
  if (category) conditions.push({ category });
  if (assignedTo === 'me') conditions.push({ assignedTo: user._id });
  else if (assignedTo === 'unassigned') conditions.push({ assignedTo: null });
  else if (assignedTo) conditions.push({ assignedTo });
  if (search) conditions.push(matchesSearch(search));

  const tickets = Ticket.find({ $and: conditions })
    .select('-description -activityHistory')
    .sort(SORT[sort])
    .populate(PEOPLE);
  return paginate(tickets, { page, limit });
}

export async function getTicket(user, id) {
  const ticket = await findVisibleTicket(user, id);
  return ticket.populate(PEOPLE_AND_HISTORY);
}

export async function createTicket(user, details) {
  const ticket = await Ticket.create({
    ...details,
    createdBy: user._id,
    activityHistory: [{ actor: user._id, action: ACTIVITY_ACTION.CREATED }],
  });
  return ticket.populate(PEOPLE_AND_HISTORY);
}

export async function updateTicket(user, id, requested) {
  const ticket = await findVisibleTicket(user, id);
  // Resending the current value is not a change and leaves no history.
  const changes = Object.fromEntries(
    Object.entries(requested).filter(([field, value]) => ticket[field] !== value),
  );
  assertCanUpdate(user, ticket, changes);
  if (Object.keys(changes).length === 0) return ticket.populate(PEOPLE_AND_HISTORY);

  const activity = [];
  const fields = { ...changes };

  if (changes.status) {
    activity.push({
      actor: user._id,
      action: ACTIVITY_ACTION.STATUS_CHANGED,
      from: ticket.status,
      to: changes.status,
    });
    if (changes.status === TICKET_STATUS.RESOLVED) fields.resolvedAt = new Date();
    if (changes.status === TICKET_STATUS.OPEN) fields.resolvedAt = null;
  }
  if (changes.priority) {
    activity.push({
      actor: user._id,
      action: ACTIVITY_ACTION.PRIORITY_CHANGED,
      from: ticket.priority,
      to: changes.priority,
    });
  }
  return saveChanges(ticket, fields, activity);
}

export async function assignTicket(user, id, agentId) {
  const ticket = await findVisibleTicket(user, id);
  assertNotClosed(ticket);

  const current = ticket.assignedTo;
  if (String(current) === String(agentId)) return ticket.populate(PEOPLE_AND_HISTORY);

  if (agentId && !(await User.exists({ _id: agentId, role: ROLES.AGENT, isActive: true }))) {
    throw new AppError(400, 'INVALID_AGENT', 'Choose an active support agent');
  }
  const activity = {
    actor: user._id,
    action: agentId ? ACTIVITY_ACTION.ASSIGNED : ACTIVITY_ACTION.UNASSIGNED,
    assignee: agentId ?? current,
  };
  return saveChanges(ticket, { assignedTo: agentId }, [activity]);
}

export async function deleteTicket(user, id) {
  const ticket = await findVisibleTicket(user, id);
  // Comments go first: if the second step fails, the ticket remains and can be deleted again.
  await Comment.deleteMany({ ticketId: ticket._id });
  await ticket.deleteOne();
}
