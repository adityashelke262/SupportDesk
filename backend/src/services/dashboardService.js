import { Ticket, User } from '../models/index.js';
import {
  ACTIVE_STATUSES,
  ROLES,
  TICKET_CATEGORY,
  TICKET_PRIORITY,
  TICKET_STATUS,
} from '../utils/constants.js';
import { DAY, startOfToday } from '../utils/dates.js';
import { listActivity } from './activityService.js';
import { countBy, countPerDay } from './analyticsService.js';

const RECENT_LIMIT = 5;
const VOLUME_DAYS = 14;

const UNASSIGNED = { assignedTo: null, status: { $in: ACTIVE_STATUSES } };

async function recentActivity(ticketFilter) {
  return (await listActivity({ ticketFilter, limit: RECENT_LIMIT })).items;
}

// The last 14 days, including today.
function ticketVolume() {
  const end = new Date(startOfToday().getTime() + DAY);
  return countPerDay('createdAt', { start: new Date(end - VOLUME_DAYS * DAY), end });
}

function summarise(byStatus) {
  const count = (status) => byStatus.find((entry) => entry.value === status).count;
  return {
    total: byStatus.reduce((sum, entry) => sum + entry.count, 0),
    open: count(TICKET_STATUS.OPEN),
    inProgress: count(TICKET_STATUS.IN_PROGRESS),
    resolved: count(TICKET_STATUS.RESOLVED),
    closed: count(TICKET_STATUS.CLOSED),
  };
}

// Starts from users, so agents without any tickets are listed too.
function agentWorkload() {
  const countStatus = (status) => ({
    $size: { $filter: { input: '$tickets', cond: { $eq: ['$$this.status', status] } } },
  });
  return User.aggregate([
    { $match: { role: ROLES.AGENT } },
    {
      $lookup: {
        from: Ticket.collection.name,
        localField: '_id',
        foreignField: 'assignedTo',
        pipeline: [{ $project: { status: 1 } }],
        as: 'tickets',
      },
    },
    {
      $project: {
        name: 1,
        isActive: 1,
        total: { $size: '$tickets' },
        open: countStatus(TICKET_STATUS.OPEN),
        inProgress: countStatus(TICKET_STATUS.IN_PROGRESS),
        resolved: countStatus(TICKET_STATUS.RESOLVED),
        closed: countStatus(TICKET_STATUS.CLOSED),
      },
    },
    { $sort: { name: 1 } },
  ]);
}

async function customerStats(user) {
  const match = { createdBy: user._id };
  const [byStatus, recentTickets] = await Promise.all([
    countBy('status', TICKET_STATUS, match),
    Ticket.find(match)
      .sort({ createdAt: -1 })
      .limit(RECENT_LIMIT)
      .select('title status priority category createdAt updatedAt'),
  ]);
  return { tickets: summarise(byStatus), recentTickets };
}

async function agentStats(user) {
  const match = { assignedTo: user._id };
  const [byStatus, unassigned, overdue, activity] = await Promise.all([
    countBy('status', TICKET_STATUS, match),
    Ticket.countDocuments(UNASSIGNED),
    Ticket.countDocuments({ ...match, dueAt: { $lt: new Date() } }),
    recentActivity(match),
  ]);
  return { tickets: summarise(byStatus), unassigned, overdue, recentActivity: activity };
}

async function adminStats() {
  const [
    byStatus,
    byPriority,
    byCategory,
    volume,
    customers,
    agents,
    unassigned,
    workload,
    activity,
  ] = await Promise.all([
    countBy('status', TICKET_STATUS),
    countBy('priority', TICKET_PRIORITY),
    countBy('category', TICKET_CATEGORY),
    ticketVolume(),
    User.countDocuments({ role: ROLES.CUSTOMER }),
    User.countDocuments({ role: ROLES.AGENT }),
    Ticket.countDocuments(UNASSIGNED),
    agentWorkload(),
    recentActivity(),
  ]);
  return {
    tickets: summarise(byStatus),
    users: { customers, agents },
    unassigned,
    byStatus,
    byPriority,
    byCategory,
    volume,
    agentWorkload: workload,
    recentActivity: activity,
  };
}

const STATS_BY_ROLE = {
  [ROLES.CUSTOMER]: customerStats,
  [ROLES.AGENT]: agentStats,
  [ROLES.ADMIN]: adminStats,
};

export function getStats(user) {
  return STATS_BY_ROLE[user.role](user);
}
