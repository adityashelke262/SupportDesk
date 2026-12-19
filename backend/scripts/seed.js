import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { Comment, Notification, SlaPolicy, Ticket, User } from '../src/models/index.js';
import { calculateDeadlines, nextDeadline } from '../src/services/slaService.js';
import {
  ACTIVITY_ACTION,
  DEFAULT_SLA_HOURS,
  NOTIFICATION_TYPE,
  TICKET_STATUS,
} from '../src/utils/constants.js';
import { HOUR } from '../src/utils/dates.js';
import { tickets, users } from './seedData.js';

const DEV_PASSWORD = process.env.SEED_PASSWORD || 'Password123!';
const MODELS = [User, Ticket, Comment, Notification, SlaPolicy];
// Notifications from the last two days stay unread.
const UNREAD_HOURS = 48;

async function prepareCollections(shouldReset) {
  const counts = await Promise.all(MODELS.map((model) => model.countDocuments()));

  if (counts.some((count) => count > 0)) {
    if (!shouldReset) {
      throw new Error('The database already has data. Use "npm run seed:reset" to delete and recreate it.');
    }
    await Promise.all(MODELS.map((model) => model.deleteMany({})));
  }
  // Build indexes first so the unique email rule applies to the seed data too.
  await Promise.all(MODELS.map((model) => model.init()));
}

// Every time is derived from the age of the ticket, and none lies in the future.
function buildTimes({ age, reply, done }) {
  const openedAt = Date.now() - age * HOUR;
  const after = (hours) => new Date(Math.min(openedAt + hours * HOUR, Date.now()));
  return {
    opened: after(0),
    assigned: after((reply ?? age) / 3),
    started: reply && after(reply * 0.9),
    replied: reply && after(reply),
    resolved: done && after(done),
    closed: done && after(done + 24),
  };
}

// Builds a history that follows the rules: created, assigned, then each status step.
function buildTicket(seed, ids) {
  const times = buildTimes(seed);
  const agent = ids[seed.agent] ?? null;
  const history = [
    { actor: ids[seed.by], action: ACTIVITY_ACTION.CREATED, timestamp: times.opened },
  ];
  if (agent) {
    const timestamp = times.assigned;
    history.push({ actor: ids.admin, action: ACTIVITY_ACTION.ASSIGNED, assignee: agent, timestamp });
  }
  const statuses = Object.values(TICKET_STATUS);
  const steps = [times.started, times.resolved, times.closed];
  steps.slice(0, statuses.indexOf(seed.status)).forEach((timestamp, i) => {
    const change = { from: statuses[i], to: statuses[i + 1] };
    history.push({ actor: agent, action: ACTIVITY_ACTION.STATUS_CHANGED, ...change, timestamp });
  });

  const ticket = {
    title: seed.title,
    description: seed.text,
    category: seed.category,
    priority: seed.priority,
    status: seed.status,
    createdBy: ids[seed.by],
    assignedTo: agent,
    createdAt: times.opened,
    slaStartedAt: times.opened,
    firstRespondedAt: times.replied ?? null,
    resolvedAt: times.resolved ?? null,
    activityHistory: history,
  };
  Object.assign(ticket, calculateDeadlines(ticket, DEFAULT_SLA_HOURS[seed.priority]));
  ticket.dueAt = nextDeadline(ticket);
  return ticket;
}

// The first answer comes at the reply time; the rest follow before the ticket was resolved.
function buildComments(seed, ticket, ids) {
  if (!seed.answer) return [];
  const thread = [[seed.agent, seed.answer], ...(seed.thread ?? [])];
  const start = ticket.firstRespondedAt.getTime();
  const end = ticket.resolvedAt?.getTime() ?? Date.now();
  return thread.map(([author, message, isInternal = false], i) => ({
    ticketId: ticket._id,
    author: ids[author],
    message,
    isInternal,
    createdAt: new Date(start + ((end - start) * i) / (thread.length + 1)),
  }));
}

// Recreates the notifications that the app would have sent for these events.
function buildNotifications(ticket, comments, ids) {
  const build = (type, actor, recipients, createdAt, status) =>
    recipients
      .filter((recipient) => recipient && !recipient.equals(actor))
      .map((recipient) => ({
        type,
        actor,
        recipient,
        status,
        ticketId: ticket._id,
        ticketTitle: ticket.title,
        createdAt,
        readAt: Date.now() - createdAt > UNREAD_HOURS * HOUR ? createdAt : null,
      }));
  const { createdBy, assignedTo } = ticket;

  const fromHistory = ticket.activityHistory.flatMap(({ action, actor, to, timestamp }) => {
    if (action === ACTIVITY_ACTION.CREATED) {
      return build(NOTIFICATION_TYPE.TICKET_CREATED, actor, [ids.admin], timestamp);
    }
    if (action === ACTIVITY_ACTION.ASSIGNED) {
      return build(NOTIFICATION_TYPE.ASSIGNED, actor, [assignedTo], timestamp);
    }
    return build(NOTIFICATION_TYPE.STATUS_CHANGED, actor, [createdBy], timestamp, to);
  });
  const fromComments = comments.flatMap(({ author, isInternal, createdAt }) =>
    isInternal
      ? build(NOTIFICATION_TYPE.INTERNAL_NOTE, author, [assignedTo], createdAt)
      : build(NOTIFICATION_TYPE.REPLY, author, [createdBy, assignedTo], createdAt),
  );
  return [...fromHistory, ...fromComments];
}

async function seed() {
  if (env.isProduction) throw new Error('Seeding is disabled in production.');

  const connection = await connectDatabase(env.MONGODB_URI);
  await prepareCollections(process.argv.includes('--reset'));

  const ids = {};
  for (const { key, ...details } of users) {
    // create() runs the hashing hook; insertMany() would store the plain password.
    const user = await User.create({ ...details, password: DEV_PASSWORD });
    ids[key] = user._id;
  }
  await SlaPolicy.insertMany(
    Object.entries(DEFAULT_SLA_HOURS).map(([priority, hours]) => ({ priority, ...hours })),
  );

  const notifications = [];
  let commentCount = 0;
  const documents = tickets.map((details) => {
    const ticket = new Ticket(buildTicket(details, ids));
    const comments = buildComments(details, ticket, ids);
    ticket.updatedAt = new Date(
      Math.max(
        ticket.activityHistory.at(-1).timestamp,
        ...comments.filter((comment) => !comment.isInternal).map((comment) => comment.createdAt),
      ),
    );
    notifications.push(...buildNotifications(ticket, comments, ids));
    commentCount += comments.length;
    return { ticket, comments };
  });

  // timestamps: false keeps the backdated values instead of the current time.
  const keepTimes = { timestamps: false };
  await Ticket.insertMany(documents.map(({ ticket }) => ticket), keepTimes);
  await Comment.insertMany(documents.flatMap(({ comments }) => comments), keepTimes);
  await Notification.insertMany(notifications, keepTimes);

  console.log(
    `Seeded "${connection.name}": ${users.length} users, ${tickets.length} tickets, ` +
      `${commentCount} comments, ${notifications.length} notifications`,
  );
}

try {
  await seed();
} catch (err) {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
