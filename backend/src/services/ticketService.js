import { Comment, Notification, Ticket, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import {
  ACTIVE_STATUSES,
  ACTIVITY_ACTION,
  NOTIFICATION_TYPE,
  ROLES,
  TICKET_STATUS,
  URGENT_PRIORITIES,
} from '../utils/constants.js';
import { toPeriod, within } from '../utils/dates.js';
import { containsText, paginate } from '../utils/query.js';
import { notify } from './notificationService.js';
import { calculateDeadlines, getPolicy, nextDeadline } from './slaService.js';
import { assertCanUpdate, assertNotClosed, visibleTo } from './ticketPolicy.js';

// _id breaks ties, so a ticket never appears on two pages.
const SORT = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
  due: { dueAt: 1, _id: 1 },
};

// Named groups of tickets that a single filter cannot express.
const QUEUES = {
  active: () => ({ status: { $in: ACTIVE_STATUSES } }),
  urgent: () => ({
    status: { $in: ACTIVE_STATUSES },
    priority: { $in: URGENT_PRIORITIES },
  }),
  overdue: () => ({ dueAt: { $lt: new Date() } }),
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
  const { search, status, priority, category, assignedTo, queue, from, to, sort, page, limit } =
    query;
  // $and keeps the visibility rule separate, so a filter can narrow it but never replace it.
  const conditions = [visibleTo(user)];

  if (status) conditions.push({ status });
  if (priority) conditions.push({ priority });
  if (category) conditions.push({ category });
  if (assignedTo === 'me') conditions.push({ assignedTo: user._id });
  else if (assignedTo === 'unassigned') conditions.push({ assignedTo: null });
  else if (assignedTo) conditions.push({ assignedTo });
  if (queue) conditions.push(QUEUES[queue]());
  if (from) conditions.push({ createdAt: within(toPeriod({ from, to })) });
  // Sorting by deadline only makes sense for tickets that have one.
  if (sort === 'due') conditions.push({ dueAt: { $ne: null } });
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

// Customers create their own tickets. Staff must say which customer a ticket is for.
async function findTicketOwner(user, customerId) {
  if (user.role === ROLES.CUSTOMER) return user._id;

  const isCustomer =
    customerId &&
    (await User.exists({ _id: customerId, role: ROLES.CUSTOMER, isActive: true }));
  if (!isCustomer) {
    const details = [{ field: 'customerId', message: 'Choose an active customer' }];
    throw new AppError(400, 'INVALID_CUSTOMER', 'Choose an active customer', details);
  }
  return customerId;
}

export async function createTicket(user, { customerId, ...details }) {
  const createdBy = await findTicketOwner(user, customerId);
  const now = new Date();
  const ticket = new Ticket({
    ...details,
    createdBy,
    createdAt: now,
    slaStartedAt: now,
    activityHistory: [{ actor: user._id, action: ACTIVITY_ACTION.CREATED }],
  });
  ticket.set(calculateDeadlines(ticket, await getPolicy(ticket.priority)));
  ticket.dueAt = nextDeadline(ticket);
  await ticket.save();

  const admins = await User.distinct('_id', { role: ROLES.ADMIN, isActive: true });
  await notify({
    type: NOTIFICATION_TYPE.TICKET_CREATED,
    ticket,
    actor: user,
    recipients: [...admins, createdBy],
  });
  return ticket.populate(PEOPLE_AND_HISTORY);
}

// A new priority or a reopened ticket gets new deadlines. Other changes keep the existing ones.
async function slaChanges(ticket, changes) {
  const isReopened =
    changes.status === TICKET_STATUS.OPEN && !ACTIVE_STATUSES.includes(ticket.status);
  const fields = isReopened ? { slaStartedAt: new Date() } : {};
  const current = { ...ticket.toObject(), ...changes, ...fields };

  if (isReopened || changes.priority) {
    Object.assign(fields, calculateDeadlines(current, await getPolicy(current.priority)));
  }
  return { ...fields, dueAt: nextDeadline({ ...current, ...fields }) };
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
  const fields = { ...changes, ...(await slaChanges(ticket, changes)) };
  const editedDetails = ['title', 'description', 'category'].filter((field) => field in changes);

  if (editedDetails.length > 0) {
    activity.push({
      actor: user._id,
      action: ACTIVITY_ACTION.DETAILS_EDITED,
      to: editedDetails.join(', '),
    });
  }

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
  const updated = await saveChanges(ticket, fields, activity);
  if (changes.status) {
    await notify({
      type: NOTIFICATION_TYPE.STATUS_CHANGED,
      ticket,
      actor: user,
      recipients: [ticket.createdBy, ticket.assignedTo],
      status: changes.status,
    });
  }
  return updated;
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
  const updated = await saveChanges(ticket, { assignedTo: agentId }, [activity]);
  await notify({
    type: NOTIFICATION_TYPE.ASSIGNED,
    ticket,
    actor: user,
    recipients: [agentId],
  });
  return updated;
}

export async function deleteTicket(user, id) {
  const ticket = await findVisibleTicket(user, id);
  // The ticket goes last: if an earlier step fails, it remains and can be deleted again.
  await Promise.all([
    Comment.deleteMany({ ticketId: ticket._id }),
    Notification.deleteMany({ ticketId: ticket._id }),
  ]);
  await ticket.deleteOne();
}
