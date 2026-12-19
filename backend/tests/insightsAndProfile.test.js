import request from 'supertest';
import app from '../src/app.js';
import { Comment, Ticket } from '../src/models/index.js';
import { loginAs, PASSWORD, ticketDetails } from './helpers.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

let admin, agent, customer;

beforeAll(async () => {
  await startTestDatabase();
  [admin, agent, customer] = await Promise.all([
    loginAs('admin', 'Morgan'),
    loginAs('agent', 'Priya'),
    loginAs('customer', 'Olivia'),
  ]);
});
afterEach(() => Promise.all([Ticket.deleteMany({}), Comment.deleteMany({})]));
afterAll(stopTestDatabase);

const at = (text) => new Date(`${text}:00Z`);
const insert = (tickets) =>
  Ticket.insertMany(
    tickets.map((fields) => ({ ...ticketDetails, createdBy: customer.id, ...fields })),
    { timestamps: false },
  );

describe('analytics', () => {
  test('calculates the figures of a period', async () => {
    await insert([
      {
        status: 'Resolved',
        assignedTo: agent.id,
        createdAt: at('2026-03-02T08:00'),
        firstRespondedAt: at('2026-03-02T10:00'),
        resolvedAt: at('2026-03-02T18:00'),
        resolutionDueAt: at('2026-03-03T08:00'),
      },
      {
        status: 'Closed',
        assignedTo: agent.id,
        createdAt: at('2026-03-03T08:00'),
        firstRespondedAt: at('2026-03-03T12:00'),
        resolvedAt: at('2026-03-04T04:00'),
        resolutionDueAt: at('2026-03-03T20:00'),
      },
      { priority: 'High', createdAt: at('2026-03-04T23:59'), dueAt: at('2026-03-05T08:00') },
      // The day before belongs to the previous period.
      { createdAt: at('2026-03-01T23:59') },
    ]);
    const res = await admin.api.get('/api/analytics?from=2026-03-02&to=2026-03-04').expect(200);

    expect(res.body.data.summary).toEqual({
      created: 3,
      resolutionRate: 67,
      avgResponseHours: 3,
      resolved: 2,
      avgResolutionHours: 15,
      slaMet: 50,
    });
    expect(res.body.data.previous).toMatchObject({ created: 1, resolutionRate: 0 });
    expect(res.body.data.now).toEqual({ unassigned: 2, overdue: 1 });
    expect(res.body.data.trend).toEqual([
      { date: '2026-03-02', created: 1, resolved: 1 },
      { date: '2026-03-03', created: 1, resolved: 0 },
      { date: '2026-03-04', created: 1, resolved: 1 },
    ]);
    expect(res.body.data.byPriority).toContainEqual({ value: 'High', count: 1 });
    expect(res.body.data.agents[0]).toMatchObject({ name: 'Priya', resolved: 2, slaMet: 50 });
  });

  test('an empty period has no averages instead of zero', async () => {
    const res = await admin.api.get('/api/analytics').expect(200);
    expect(res.body.data.trend).toHaveLength(30);
    expect(res.body.data.summary).toMatchObject({
      created: 0,
      resolutionRate: null,
      avgResponseHours: null,
      slaMet: null,
    });
  });

  test('rejects impossible periods', async () => {
    for (const query of ['from=2026-03-04&to=2026-03-02', 'from=2020-01-01&to=2026-01-01', 'to=x']) {
      await admin.api.get(`/api/analytics?${query}`).expect(400);
    }
  });
});

describe('activity', () => {
  test('merges changes and replies, newest first, across pages', async () => {
    const [ticket] = await insert([
      {
        activityHistory: [
          { actor: customer.id, action: 'created', timestamp: at('2026-03-01T08:00') },
          { actor: admin.id, action: 'assigned', assignee: agent.id, timestamp: at('2026-03-01T10:00') },
        ],
      },
    ]);
    await Comment.insertMany(
      [
        { message: 'Hi', createdAt: at('2026-03-01T09:00') },
        { message: 'Note', isInternal: true, createdAt: at('2026-03-01T11:00') },
      ].map((fields) => ({ ticketId: ticket._id, author: agent.id, ...fields })),
      { timestamps: false },
    );
    const page = async (number) =>
      (await admin.api.get(`/api/activity?limit=3&page=${number}`).expect(200)).body;

    const first = await page(1);
    expect(first.data.map((entry) => entry.action)).toEqual(['noted', 'assigned', 'replied']);
    expect(first.data[1]).toMatchObject({ actor: 'Morgan', assignee: { name: 'Priya' } });
    expect(first.meta).toMatchObject({ total: 4, totalPages: 2 });
    expect((await page(2)).data.map((entry) => entry.action)).toEqual(['created']);
  });
});

test('only administrators see analytics and activity', async () => {
  for (const { api } of [agent, customer]) {
    await api.get('/api/analytics').expect(403);
    await api.get('/api/activity').expect(403);
  }
});

test('staff can look up customers, but customers cannot', async () => {
  const res = await agent.api.get('/api/users/customers?search=oliv').expect(200);
  expect(res.body.data).toEqual([
    { _id: customer.id, name: 'Olivia', email: 'olivia@example.com' },
  ]);
  await customer.api.get('/api/users/customers').expect(403);
  await agent.api.get('/api/users').expect(403);
});

describe('profile', () => {
  test('people change their own name and nothing else', async () => {
    const { api } = await loginAs('customer', 'Hannah');
    const res = await api.patch('/api/auth/me').send({ name: 'Hannah Cole' }).expect(200);
    expect(res.body.data).toMatchObject({ name: 'Hannah Cole', role: 'customer' });
    await api.patch('/api/auth/me').send({ name: 'Hannah', role: 'admin' }).expect(400);
  });

  test('a new password needs the old one and ends other sessions', async () => {
    const { api } = await loginAs('customer', 'Victor');
    const credentials = { email: 'victor@example.com', password: PASSWORD };
    const other = request.agent(app);
    await other.post('/api/auth/login').send(credentials).expect(200);
    const change = (currentPassword) =>
      api.patch('/api/auth/password').send({ currentPassword, newPassword: 'Different456' });

    const wrong = await change('Wrong12345').expect(400);
    expect(wrong.body.error.code).toBe('INCORRECT_PASSWORD');
    await other.get('/api/auth/me').expect(200);

    // Tokens record whole seconds, so wait until the old ones are clearly older.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const res = await change(PASSWORD).expect(200);
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);

    await api.get('/api/auth/me').expect(200);
    await other.get('/api/auth/me').expect(401);
    await request(app).post('/api/auth/login').send(credentials).expect(401);
  });
});
