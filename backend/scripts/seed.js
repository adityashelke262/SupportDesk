import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { Comment, Ticket, User } from '../src/models/index.js';
import { ACTIVITY_ACTION, TICKET_STATUS } from '../src/utils/constants.js';
import { tickets, users } from './seedData.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const DEV_PASSWORD = process.env.SEED_PASSWORD || 'Password123!';

// The statuses a ticket passes through to reach its final one.
const LIFECYCLE = Object.values(TICKET_STATUS);

async function prepareCollections(shouldReset) {
  const models = [User, Ticket, Comment];
  const counts = await Promise.all(models.map((model) => model.countDocuments()));

  if (counts.some((count) => count > 0)) {
    if (!shouldReset) {
      throw new Error('The database already has data. Use "npm run seed:reset" to delete and recreate it.');
    }
    await Promise.all(models.map((model) => model.deleteMany({})));
  }
  // Build indexes first so the unique email rule applies to the seed data too.
  await Promise.all(models.map((model) => model.init()));
}

// Builds a history consistent with the rules: created, then assigned, then each status step.
function buildTicket(seed, ids) {
  const openedAt = Date.now() - seed.daysAgo * DAY - 3 * HOUR;
  const agent = seed.assignedTo && ids[seed.assignedTo];
  const history = [{ actor: ids[seed.createdBy], action: ACTIVITY_ACTION.CREATED }];

  if (agent) history.push({ actor: ids.admin, action: ACTIVITY_ACTION.ASSIGNED, assignee: agent });

  for (let step = 1; step <= LIFECYCLE.indexOf(seed.status); step += 1) {
    history.push({
      actor: agent,
      action: ACTIVITY_ACTION.STATUS_CHANGED,
      from: LIFECYCLE[step - 1],
      to: LIFECYCLE[step],
    });
  }

  // Half an hour between events keeps every timestamp in the past.
  const activityHistory = history.map((entry, i) => ({
    ...entry,
    timestamp: new Date(openedAt + (i * HOUR) / 2),
  }));
  const resolved = activityHistory.find((entry) => entry.to === TICKET_STATUS.RESOLVED);

  return {
    title: seed.title,
    description: seed.description,
    category: seed.category,
    priority: seed.priority,
    status: seed.status,
    createdBy: ids[seed.createdBy],
    assignedTo: agent || null,
    resolvedAt: resolved?.timestamp ?? null,
    activityHistory,
    createdAt: new Date(openedAt),
    updatedAt: activityHistory.at(-1).timestamp,
  };
}

// Replies fall between the assignment and the next status change.
function buildComments(seed, ticket, ids) {
  return seed.comments.map(([author, message], i) => ({
    ticketId: ticket._id,
    author: ids[author],
    message,
    createdAt: new Date(ticket.createdAt.getTime() + HOUR / 2 + (i + 1) * (HOUR / 6)),
  }));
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

  // timestamps: false keeps the backdated values instead of the current time.
  const created = await Ticket.insertMany(
    tickets.map((ticket) => buildTicket(ticket, ids)),
    { timestamps: false },
  );
  const comments = tickets.flatMap((ticket, i) => buildComments(ticket, created[i], ids));
  await Comment.insertMany(comments, { timestamps: false });

  console.log(
    `Seeded "${connection.name}": ${users.length} users, ${created.length} tickets, ${comments.length} comments`,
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
