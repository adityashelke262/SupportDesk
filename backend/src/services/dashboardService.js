import { Ticket, User } from '../models/index.js';
import { ROLES, TICKET_CATEGORY, TICKET_PRIORITY, TICKET_STATUS } from '../utils/constants.js';

const RECENT_LIMIT = 5;
const VOLUME_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

// Counts tickets per value of a field, including the values that have none.
async function countBy(field, values, match = {}) {
  const groups = await Ticket.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = new Map(groups.map(({ _id, count }) => [_id, count]));
  return Object.values(values).map((value) => ({ value, count: counts.get(value) ?? 0 }));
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

// Turns each ticket's embedded history into one combined list, newest first.
function recentActivity(match = {}) {
  return Ticket.aggregate([
    { $match: match },
    { $unwind: '$activityHistory' },
    { $sort: { 'activityHistory.timestamp': -1 } },
    { $limit: RECENT_LIMIT },
    {
      $lookup: {
        from: User.collection.name,
        localField: 'activityHistory.actor',
        foreignField: '_id',
        as: 'actor',
      },
    },
    {
      $project: {
        _id: 0,
        ticketId: '$_id',
        title: 1,
        actor: { $first: '$actor.name' },
        action: '$activityHistory.action',
        from: '$activityHistory.from',
        to: '$activityHistory.to',
        timestamp: '$activityHistory.timestamp',
      },
    },
  ]);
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

// Tickets created per day (UTC), oldest first. Days without tickets are included as zero.
async function ticketVolume() {
  const today = new Date().setUTCHours(0, 0, 0, 0);
  const days = Array.from({ length: VOLUME_DAYS }, (_, i) =>
    new Date(today - (VOLUME_DAYS - 1 - i) * DAY).toISOString().slice(0, 10),
  );
  const groups = await Ticket.aggregate([
    { $match: { createdAt: { $gte: new Date(days[0]) } } },
    {
      $group: {
        _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } },
        count: { $sum: 1 },
      },
    },
  ]);
  const counts = new Map(groups.map(({ _id, count }) => [_id, count]));
  return days.map((date) => ({ date, count: counts.get(date) ?? 0 }));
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
  const [byStatus, unassigned, activity] = await Promise.all([
    countBy('status', TICKET_STATUS, match),
    Ticket.countDocuments({ assignedTo: null }),
    recentActivity(match),
  ]);
  return { tickets: summarise(byStatus), unassigned, recentActivity: activity };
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
    Ticket.countDocuments({ assignedTo: null }),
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
