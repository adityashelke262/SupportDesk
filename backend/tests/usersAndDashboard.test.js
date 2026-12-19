import { Ticket } from '../src/models/index.js';
import { loginAs, ticketDetails } from './helpers.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

let admin, agent, idleAgent, customer, stranger;

beforeAll(async () => {
  await startTestDatabase();
  [admin, agent, idleAgent, customer, stranger] = await Promise.all([
    loginAs('admin', 'Morgan'),
    loginAs('agent', 'Priya'),
    loginAs('agent', 'Zane'),
    loginAs('customer', 'Olivia'),
    loginAs('customer', 'Sam'),
  ]);
  const history = [{ actor: customer.id, action: 'created' }];
  const base = { ...ticketDetails, createdBy: customer.id, activityHistory: history };
  await Ticket.create([
    { ...base, assignedTo: agent.id, priority: 'High' },
    { ...base, assignedTo: agent.id, status: 'Resolved' },
    { ...base, createdBy: stranger.id },
  ]);
});
afterAll(stopTestDatabase);

const stats = async ({ api }) => (await api.get('/api/dashboard/stats')).body.data;

describe('dashboard', () => {
  test('a customer sees only their own numbers', async () => {
    const data = await stats(customer);
    expect(data.tickets).toEqual({ total: 2, open: 1, inProgress: 0, resolved: 1, closed: 0 });
    expect(data.recentTickets).toHaveLength(2);
    expect(Object.keys(data)).toEqual(['tickets', 'recentTickets']);
  });

  test('an agent sees their workload but no admin statistics', async () => {
    const data = await stats(agent);
    expect(data.tickets.total).toBe(2);
    expect(data.unassigned).toBe(1);
    expect(data.recentActivity[0]).toMatchObject({ actor: 'Olivia', action: 'created' });
    expect(data).not.toHaveProperty('users');
    expect(data).not.toHaveProperty('agentWorkload');
    expect((await stats(idleAgent)).tickets.total).toBe(0);
  });

  test('an admin sees totals, groups and workload', async () => {
    const data = await stats(admin);
    expect(data.tickets.total).toBe(3);
    expect(data.users).toEqual({ customers: 2, agents: 2 });
    expect(data.byStatus).toContainEqual({ value: 'Closed', count: 0 });
    expect(data.byPriority).toContainEqual({ value: 'High', count: 1 });
    expect(data.byCategory).toContainEqual({ value: 'Billing', count: 3 });
    expect(data.agentWorkload).toMatchObject([
      { name: 'Priya', total: 2, open: 1, inProgress: 0, resolved: 1, closed: 0 },
      { name: 'Zane', total: 0 },
    ]);
  });
});

test('ticket volume covers 14 days and leaves out older tickets', async () => {
  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const old = { ...ticketDetails, title: 'Backdated', createdBy: customer.id };
  await Ticket.insertMany(
    [
      { ...old, createdAt: daysAgo(3) },
      { ...old, createdAt: daysAgo(30) },
    ],
    { timestamps: false },
  );
  const { volume } = await stats(admin);
  await Ticket.deleteMany({ title: 'Backdated' });

  expect(volume).toHaveLength(14);
  expect(volume.at(-1)).toEqual({ date: daysAgo(0).toISOString().slice(0, 10), count: 3 });
  expect(volume.at(-4).count).toBe(1);
  expect(volume.reduce((sum, day) => sum + day.count, 0)).toBe(4);
});

describe('user management', () => {
  test('only administrators have access', async () => {
    for (const { api } of [customer, agent]) {
      await api.get('/api/users').expect(403);
      await api.get(`/api/users/${admin.id}`).expect(403);
      await api.patch(`/api/users/${customer.id}/status`).send({ isActive: false }).expect(403);
    }
  });

  test('lists, filters and never includes passwords', async () => {
    const all = await admin.api.get('/api/users');
    expect(all.body.meta.total).toBe(5);
    expect(JSON.stringify(all.body)).not.toMatch(/password|\$2b\$/);
    const agents = await admin.api.get('/api/users?role=agent&isActive=true&search=pri');
    expect(agents.body.data.map((user) => user.name)).toEqual(['Priya']);
  });

  test('deactivates and reactivates a user', async () => {
    const url = `/api/users/${stranger.id}/status`;
    const res = await admin.api.patch(url).send({ isActive: false });
    expect(res.body.data.isActive).toBe(false);
    await stranger.api.get('/api/tickets').expect(401);
    await admin.api.patch(url).send({ isActive: true }).expect(200);
    await stranger.api.get('/api/tickets').expect(200);
  });

  test('rejects self-deactivation, role changes and unknown users', async () => {
    await admin.api.patch(`/api/users/${admin.id}/status`).send({ isActive: false }).expect(409);
    await admin.api
      .patch(`/api/users/${customer.id}/status`)
      .send({ isActive: true, role: 'admin' })
      .expect(400);
    await admin.api.get('/api/users/aaaaaaaaaaaaaaaaaaaaaaaa').expect(404);
  });
});
