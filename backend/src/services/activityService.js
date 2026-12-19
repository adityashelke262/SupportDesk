import { Comment, Ticket, User } from '../models/index.js';

const lookupName = (localField, as) => ({
  $lookup: {
    from: User.collection.name,
    localField,
    foreignField: '_id',
    pipeline: [{ $project: { _id: 0, name: 1 } }],
    as,
  },
});

// Turns each ticket's embedded history into one combined list, newest first.
function historyEntries(match, limit) {
  return Ticket.aggregate([
    { $match: match },
    { $unwind: { path: '$activityHistory', includeArrayIndex: 'position' } },
    { $sort: { 'activityHistory.timestamp': -1, _id: 1, position: -1 } },
    { $limit: limit },
    lookupName('activityHistory.actor', 'actor'),
    lookupName('activityHistory.assignee', 'assignee'),
    {
      $project: {
        _id: 0,
        ticketId: '$_id',
        title: 1,
        actor: { $first: '$actor.name' },
        assignee: { $first: '$assignee' },
        action: '$activityHistory.action',
        from: '$activityHistory.from',
        to: '$activityHistory.to',
        timestamp: '$activityHistory.timestamp',
      },
    },
  ]);
}

function commentEntries(match, limit) {
  return Comment.aggregate([
    { $match: match },
    { $sort: { createdAt: -1, _id: -1 } },
    { $limit: limit },
    lookupName('author', 'actor'),
    {
      $lookup: {
        from: Ticket.collection.name,
        localField: 'ticketId',
        foreignField: '_id',
        pipeline: [{ $project: { title: 1 } }],
        as: 'ticket',
      },
    },
    {
      $project: {
        _id: 0,
        ticketId: 1,
        title: { $first: '$ticket.title' },
        actor: { $first: '$actor.name' },
        action: { $cond: ['$isInternal', 'noted', 'replied'] },
        timestamp: '$createdAt',
      },
    },
  ]);
}

async function countHistory(match) {
  const [result] = await Ticket.aggregate([
    { $match: match },
    { $group: { _id: null, count: { $sum: { $size: '$activityHistory' } } } },
  ]);
  return result?.count ?? 0;
}

// For staff only, because it mentions internal notes.
// Changes and replies live in two collections, so enough of each is read and then merged.
export async function listActivity({ ticketFilter = {}, page = 1, limit }) {
  const isFiltered = Object.keys(ticketFilter).length > 0;
  const commentFilter = isFiltered
    ? { ticketId: { $in: await Ticket.distinct('_id', ticketFilter) } }
    : {};
  const needed = page * limit;

  const [history, comments, historyCount, commentCount] = await Promise.all([
    historyEntries(ticketFilter, needed),
    commentEntries(commentFilter, needed),
    countHistory(ticketFilter),
    Comment.countDocuments(commentFilter),
  ]);
  const items = [...history, ...comments]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(needed - limit, needed);
  const total = historyCount + commentCount;
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
