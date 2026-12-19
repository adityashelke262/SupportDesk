import { Ticket, User } from '../models/index.js';
import {
  ACTIVE_STATUSES,
  ROLES,
  TICKET_CATEGORY,
  TICKET_PRIORITY,
  TICKET_STATUS,
} from '../utils/constants.js';
import { DAY, HOUR, toDateText, toPeriod, within } from '../utils/dates.js';

const FINISHED = [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED];

const hoursBetween = (from, to) => ({ $divide: [{ $subtract: [to, from] }, HOUR] });
const round = (value) => (value == null ? null : Math.round(value * 10) / 10);
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);
const toMap = (groups) => new Map(groups.map((group) => [String(group._id), group]));

// Counts tickets per value of a field, including the values that have none.
export async function countBy(field, values, match = {}) {
  const groups = await Ticket.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = toMap(groups);
  return Object.values(values).map((value) => ({ value, count: counts.get(value)?.count ?? 0 }));
}

export async function countPerDay(field, { start, end }) {
  const groups = await Ticket.aggregate([
    { $match: { [field]: within({ start, end }) } },
    {
      $group: {
        _id: { $dateToString: { date: `$${field}`, format: '%Y-%m-%d' } },
        count: { $sum: 1 },
      },
    },
  ]);
  const counts = toMap(groups);
  return Array.from({ length: Math.round((end - start) / DAY) }, (_, i) => {
    const date = toDateText(new Date(start.getTime() + i * DAY));
    return { date, count: counts.get(date)?.count ?? 0 };
  });
}

// Figures about the tickets created in a period.
async function summariseCreated(period) {
  const [result] = await Ticket.aggregate([
    { $match: { createdAt: within(period) } },
    {
      $group: {
        _id: null,
        created: { $sum: 1 },
        finished: { $sum: { $cond: [{ $in: ['$status', FINISHED] }, 1, 0] } },
        // $avg ignores tickets that have no reply yet.
        responseHours: {
          $avg: {
            $cond: ['$firstRespondedAt', hoursBetween('$createdAt', '$firstRespondedAt'), null],
          },
        },
      },
    },
  ]);
  return {
    created: result?.created ?? 0,
    resolutionRate: percent(result?.finished, result?.created),
    avgResponseHours: round(result?.responseHours),
  };
}

// Figures about the tickets resolved in a period, in total (null) or per agent.
async function summariseResolved(period, groupBy = null) {
  const hasTarget = { $gt: ['$resolutionDueAt', null] };
  const groups = await Ticket.aggregate([
    { $match: { resolvedAt: within(period) } },
    {
      $group: {
        _id: groupBy,
        resolved: { $sum: 1 },
        hours: { $avg: hoursBetween('$createdAt', '$resolvedAt') },
        withTarget: { $sum: { $cond: [hasTarget, 1, 0] } },
        onTime: {
          $sum: {
            $cond: [{ $and: [hasTarget, { $lte: ['$resolvedAt', '$resolutionDueAt'] }] }, 1, 0],
          },
        },
      },
    },
  ]);
  return groups.map(({ _id, resolved, hours, withTarget, onTime }) => ({
    _id,
    resolved,
    avgResolutionHours: round(hours),
    slaMet: percent(onTime, withTarget),
  }));
}

async function agentPerformance(period) {
  const [agents, current, finished] = await Promise.all([
    User.find({ role: ROLES.AGENT }).sort({ name: 1 }),
    Ticket.aggregate([
      { $match: { status: { $in: ACTIVE_STATUSES }, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          active: { $sum: 1 },
          overdue: {
            $sum: {
              $cond: [{ $and: [{ $gt: ['$dueAt', null] }, { $lt: ['$dueAt', '$$NOW'] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    summariseResolved(period, '$assignedTo'),
  ]);
  const currentByAgent = toMap(current);
  const finishedByAgent = toMap(finished);

  return agents.map(({ _id, name, isActive }) => {
    const now = currentByAgent.get(String(_id));
    const done = finishedByAgent.get(String(_id));
    return {
      _id,
      name,
      isActive,
      active: now?.active ?? 0,
      overdue: now?.overdue ?? 0,
      resolved: done?.resolved ?? 0,
      avgResolutionHours: done?.avgResolutionHours ?? null,
      slaMet: done?.slaMet ?? null,
    };
  });
}

export async function getAnalytics({ from, to }) {
  const period = toPeriod({ from, to });
  const previous = {
    start: new Date(period.start - (period.end - period.start)),
    end: period.start,
  };
  const created = { createdAt: within(period) };
  const active = { status: { $in: ACTIVE_STATUSES } };

  const [
    createdSummary,
    [resolvedSummary],
    previousSummary,
    unassigned,
    overdue,
    createdPerDay,
    resolvedPerDay,
    byStatus,
    byPriority,
    byCategory,
    agents,
  ] = await Promise.all([
    summariseCreated(period),
    summariseResolved(period),
    summariseCreated(previous),
    Ticket.countDocuments({ ...active, assignedTo: null }),
    Ticket.countDocuments({ dueAt: { $lt: new Date() } }),
    countPerDay('createdAt', period),
    countPerDay('resolvedAt', period),
    countBy('status', TICKET_STATUS, created),
    countBy('priority', TICKET_PRIORITY, created),
    countBy('category', TICKET_CATEGORY, created),
    agentPerformance(period),
  ]);

  return {
    period: { from, to },
    summary: {
      ...createdSummary,
      resolved: resolvedSummary?.resolved ?? 0,
      avgResolutionHours: resolvedSummary?.avgResolutionHours ?? null,
      slaMet: resolvedSummary?.slaMet ?? null,
    },
    previous: previousSummary,
    // These describe this moment, not the chosen period.
    now: { unassigned, overdue },
    trend: createdPerDay.map(({ date, count }, i) => ({
      date,
      created: count,
      resolved: resolvedPerDay[i].count,
    })),
    byStatus,
    byPriority,
    byCategory,
    agents,
  };
}
