import request from 'supertest';
import app from '../src/app.js';
import { Comment, Ticket, User } from '../src/models/index.js';
import { loginAs, ticketDetails } from './helpers.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

const DAY = 24 * 60 * 60 * 1000;
let admin, agent, otherAgent, customer, stranger;

beforeAll(async () => {
  await startTestDatabase();
  [admin, agent, otherAgent, customer, stranger] = await Promise.all([
    loginAs('admin', 'Morgan'),
    loginAs('agent', 'Priya'),
    loginAs('agent', 'Daniel'),
    loginAs('customer', 'Olivia'),
    loginAs('customer', 'Sam'),
  ]);
});
afterEach(() => Promise.all([Ticket.deleteMany({}), Comment.deleteMany({})]));
afterAll(stopTestDatabase);

// Inserts a ticket directly in the state a test needs. It belongs to the customer.
async function ticketWith(fields = {}) {
  const ticket = await Ticket.create({ ...ticketDetails, createdBy: customer.id, ...fields });
  return `/api/tickets/${ticket._id}`;
}
const assigned = (fields) => ticketWith({ assignedTo: agent.id, ...fields });

describe('creating', () => {
  test('a customer creates an open ticket with history', async () => {
    const res = await customer.api.post('/api/tickets').send(ticketDetails);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Open', priority: 'Medium', assignedTo: null });
    expect(res.body.data.createdBy._id).toBe(customer.id);
    expect(res.body.data.activityHistory).toHaveLength(1);
  });

  test('protected fields in the request have no effect', async () => {
    const res = await customer.api
      .post('/api/tickets')
      .send({ ...ticketDetails, createdBy: stranger.id, assignedTo: agent.id, status: 'Closed' });
    expect(res.body.data).toMatchObject({ status: 'Open', assignedTo: null });
    expect(res.body.data.createdBy._id).toBe(customer.id);
  });

  test('invalid details are rejected', async () => {
    await customer.api.post('/api/tickets').send({ title: 'Hi' }).expect(400);
  });

  test('staff create a ticket for a customer, who becomes its owner', async () => {
    const send = (customerId) =>
      agent.api.post('/api/tickets').send({ ...ticketDetails, customerId });
    const res = await send(customer.id).expect(201);
    expect(res.body.data.createdBy._id).toBe(customer.id);
    expect(res.body.data.activityHistory[0].actor._id).toBe(agent.id);

    for (const invalid of [undefined, otherAgent.id, '6710aa0f0f0f0f0f0f0f0f0f']) {
      const rejected = await send(invalid).expect(400);
      expect(rejected.body.error.code).toBe('INVALID_CUSTOMER');
    }
  });

  test('a customer cannot create a ticket in the name of someone else', async () => {
    const res = await customer.api
      .post('/api/tickets')
      .send({ ...ticketDetails, customerId: stranger.id });
    expect(res.body.data.createdBy._id).toBe(customer.id);
  });
});

describe('visibility', () => {
  test('another customer gets 404 on every ticket route', async () => {
    const url = await ticketWith();
    await customer.api.get(url).expect(200);
    await stranger.api.get(url).expect(404);
    await stranger.api.patch(url).send({ title: 'Taken over' }).expect(404);
    await stranger.api.get(`${url}/comments`).expect(404);
    await stranger.api.post(`${url}/comments`).send({ message: 'Hello' }).expect(404);
  });

  test('agents see assigned and unassigned tickets only', async () => {
    const mine = await assigned();
    const unassigned = await ticketWith();
    await agent.api.get(mine).expect(200);
    await agent.api.get(unassigned).expect(200);
    await otherAgent.api.get(mine).expect(404);

    const total = async ({ api }) => (await api.get('/api/tickets')).body.meta.total;
    expect(await total(admin)).toBe(2);
    expect(await total(agent)).toBe(2);
    expect(await total(otherAgent)).toBe(1);
    expect(await total(stranger)).toBe(0);
  });

  test('a filter cannot widen what a user sees', async () => {
    await assigned();
    const res = await otherAgent.api.get(`/api/tickets?assignedTo=${agent.id}`);
    expect(res.body.meta.total).toBe(0);
  });

  test('malformed ids give 400 and unknown ids give 404', async () => {
    await admin.api.get('/api/tickets/not-an-id').expect(400);
    await admin.api.get('/api/tickets/aaaaaaaaaaaaaaaaaaaaaaaa').expect(404);
    await admin.api.get('/api/tickets/%E0%A4%A').expect(400);
  });
});

describe('listing', () => {
  beforeEach(async () => {
    await ticketWith({ title: 'Printer (a.b) jam', priority: 'High' });
    await ticketWith({ title: 'Second request', status: 'Closed' });
    await ticketWith({ title: 'Third request', assignedTo: agent.id });
  });
  const list = async (query) => (await admin.api.get(`/api/tickets?${query}`)).body;

  test('pages do not overlap', async () => {
    const first = await list('limit=2&page=1');
    const second = await list('limit=2&page=2');
    expect(first.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    const ids = [...first.data, ...second.data].map((ticket) => ticket._id);
    expect(new Set(ids).size).toBe(3);
  });

  test.each([
    ['status=Closed', 1],
    ['priority=High', 1],
    ['assignedTo=unassigned', 2],
    ['search=REQUEST', 2],
    ['search=(a.b)', 1],
    ['search=.*', 0],
    ['search=request&status=Open', 1],
  ])('%s finds %i', async (query, expected) => {
    expect((await list(query)).meta.total).toBe(expected);
  });

  test('finds a ticket by its short reference', async () => {
    const [ticket] = (await list('search=Printer')).data;
    const reference = ticket._id.slice(-6).toUpperCase();
    const { data } = await list(`search=${encodeURIComponent(`#${reference}`)}`);
    expect(data.map(({ _id }) => _id)).toEqual([ticket._id]);
  });

  test('invalid options are rejected', async () => {
    await admin.api.get('/api/tickets?limit=5000').expect(400);
    await admin.api.get('/api/tickets?status=Pending').expect(400);
    await admin.api.get('/api/tickets?search=a%00b').expect(400);
  });
});

describe('status changes', () => {
  const change = ({ api }, url, status) => api.patch(url).send({ status });

  test('the full lifecycle works and is recorded', async () => {
    const url = await assigned();
    await change(agent, url, 'In Progress').expect(200);
    const resolved = await change(agent, url, 'Resolved');
    expect(resolved.body.data.resolvedAt).not.toBeNull();
    const reopened = await change(customer, url, 'Open');
    expect(reopened.body.data.resolvedAt).toBeNull();
    expect(reopened.body.data.activityHistory.at(-1)).toMatchObject({
      action: 'status_changed',
      from: 'Resolved',
      to: 'Open',
      actor: { name: 'Olivia' },
    });
  });

  // Every combination not listed here must be rejected, even for an admin.
  const ALLOWED = {
    Open: ['In Progress'],
    'In Progress': ['Open', 'Resolved'],
    Resolved: ['Closed', 'Open'],
    Closed: ['Open'],
  };
  const pairs = Object.keys(ALLOWED).flatMap((from) =>
    Object.keys(ALLOWED)
      .filter((to) => to !== from)
      .map((to) => [from, to, ALLOWED[from].includes(to) ? 200 : 409]),
  );
  test.each(pairs)('admin: %s to %s gives %i', async (from, to, expected) => {
    const url = await ticketWith({ status: from });
    await change(admin, url, to).expect(expected);
  });

  test('customers can reopen for 7 days only', async () => {
    const resolvedDaysAgo = (days) =>
      ticketWith({ status: 'Resolved', resolvedAt: new Date(Date.now() - days * DAY) });
    await change(customer, await resolvedDaysAgo(6), 'Open').expect(200);
    const late = await change(customer, await resolvedDaysAgo(8), 'Open');
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe('REOPEN_WINDOW_EXPIRED');
  });

  test('roles cannot exceed their permissions', async () => {
    await change(customer, await ticketWith(), 'In Progress').expect(403);
    await change(customer, await ticketWith({ status: 'Resolved', resolvedAt: new Date() }), 'Closed').expect(403);
    await change(agent, await assigned({ status: 'Closed' }), 'Open').expect(403);
    await change(agent, await ticketWith(), 'In Progress').expect(403);
  });

  test('when two people act at once, only one succeeds', async () => {
    const url = await ticketWith({ status: 'In Progress' });
    const results = await Promise.all([
      change(admin, url, 'Open'),
      change(admin, url, 'Resolved'),
    ]);
    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([200, 409]);
    const { activityHistory } = await Ticket.findOne();
    expect(activityHistory).toHaveLength(1);
  });
});

describe('editing', () => {
  test('a customer edits details only while the ticket is open', async () => {
    const changes = { title: 'A clearer title' };
    const res = await customer.api.patch(await ticketWith()).send(changes);
    expect(res.body.data.title).toBe(changes.title);
    await customer.api.patch(await ticketWith({ status: 'In Progress' })).send(changes).expect(409);
  });

  test('priority belongs to staff, details do not belong to agents', async () => {
    const url = await assigned();
    await customer.api.patch(url).send({ priority: 'Critical' }).expect(403);
    await agent.api.patch(url).send({ title: 'Agent title' }).expect(403);
    const res = await agent.api.patch(url).send({ priority: 'High' });
    expect(res.body.data.activityHistory.at(-1)).toMatchObject({ from: 'Medium', to: 'High' });
  });

  test('one forbidden field blocks the whole update', async () => {
    const url = await assigned();
    await agent.api.patch(url).send({ priority: 'High', title: 'Agent title' }).expect(403);
    expect((await Ticket.findOne()).priority).toBe('Medium');
  });

  test('empty, unknown and protected fields are rejected', async () => {
    const url = await ticketWith();
    await admin.api.patch(url).send({}).expect(400);
    await admin.api.patch(url).send({ createdBy: stranger.id }).expect(400);
    await admin.api.patch(url).send({ assignedTo: agent.id }).expect(400);
  });

  test('closed tickets are frozen, and repeating a value adds no history', async () => {
    const closed = await ticketWith({ status: 'Closed' });
    await admin.api.patch(closed).send({ priority: 'High' }).expect(409);
    const open = await ticketWith();
    const res = await admin.api.patch(open).send({ priority: 'Medium' });
    expect(res.status).toBe(200);
    expect(res.body.data.activityHistory).toHaveLength(0);
  });
});

describe('assigning', () => {
  test('an admin assigns and unassigns an agent', async () => {
    const url = await ticketWith();
    const res = await admin.api.patch(`${url}/assign`).send({ agentId: agent.id });
    expect(res.body.data.assignedTo).toMatchObject({ _id: agent.id, name: 'Priya' });
    const cleared = await admin.api.patch(`${url}/assign`).send({ agentId: null });
    expect(cleared.body.data.assignedTo).toBeNull();
    expect(cleared.body.data.activityHistory.map((entry) => entry.action)).toEqual([
      'assigned',
      'unassigned',
    ]);
  });

  test('agents and customers cannot assign', async () => {
    const url = await ticketWith();
    await agent.api.patch(`${url}/assign`).send({ agentId: agent.id }).expect(403);
    await customer.api.patch(`${url}/assign`).send({ agentId: agent.id }).expect(403);
  });

  test('only an active agent can be assigned, and never to a closed ticket', async () => {
    const assign = (url, agentId) => admin.api.patch(`${url}/assign`).send({ agentId });
    const url = await ticketWith();
    await assign(url, customer.id).expect(400);
    const inactive = await User.create({
      name: 'Former Agent',
      email: 'former@example.com',
      password: 'Password123!',
      role: 'agent',
      isActive: false,
    });
    await assign(url, String(inactive._id)).expect(400);
    await assign(await ticketWith({ status: 'Closed' }), agent.id).expect(409);
  });
});

describe('deleting', () => {
  test('only an admin can delete, and comments go too', async () => {
    const url = await assigned();
    await customer.api.post(`${url}/comments`).send({ message: 'Hello' }).expect(201);
    await customer.api.delete(url).expect(403);
    await agent.api.delete(url).expect(403);
    await admin.api.delete(url).expect(200);
    await admin.api.get(url).expect(404);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe('comments', () => {
  test('the customer and assigned agent can talk in order', async () => {
    const url = `${await assigned()}/comments`;
    await customer.api.post(url).send({ message: 'Any news?' }).expect(201);
    await agent.api.post(url).send({ message: 'Looking now.' }).expect(201);
    const res = await customer.api.get(url);
    expect(res.body.meta).toMatchObject({ total: 2, limit: 50 });
    expect(res.body.data.map(({ author, message }) => [author.name, author.role, message])).toEqual([
      ['Olivia', 'customer', 'Any news?'],
      ['Priya', 'agent', 'Looking now.'],
    ]);
  });

  test('agents can read but not answer unassigned tickets', async () => {
    const url = `${await ticketWith()}/comments`;
    await agent.api.get(url).expect(200);
    await agent.api.post(url).send({ message: 'Hello' }).expect(403);
  });

  test('blank messages and closed tickets are rejected', async () => {
    await customer.api.post(`${await ticketWith()}/comments`).send({ message: '  ' }).expect(400);
    const closed = await ticketWith({ status: 'Closed' });
    await customer.api.post(`${closed}/comments`).send({ message: 'Hello' }).expect(409);
  });

  test('a reply moves the ticket up the recently updated list', async () => {
    const url = await ticketWith({ title: 'Older ticket' });
    await ticketWith({ title: 'Newer ticket' });
    await customer.api.post(`${url}/comments`).send({ message: 'Bump' }).expect(201);
    const res = await customer.api.get('/api/tickets?sort=updated');
    expect(res.body.data[0].title).toBe('Older ticket');
  });
});

describe('security', () => {
  let url;

  beforeEach(async () => {
    // Creates an assigned ticket belonging to customer, visible to agent.
    const ticket = await Ticket.create({
      ...ticketDetails,
      createdBy: customer.id,
      assignedTo: agent.id,
    });
    url = `/api/tickets/${ticket._id}`;
  });

  test('unauthenticated GET on ticket comments returns 401', async () => {
    await request(app).get(`${url}/comments`).expect(401);
  });

  test('unauthenticated POST on ticket comments returns 401', async () => {
    await request(app)
      .post(`${url}/comments`)
      .send({ message: 'Hello' })
      .expect(401);
  });

  test('an agent cannot patch a ticket assigned to another agent', async () => {
    await otherAgent.api.patch(url).send({ status: 'In Progress' }).expect(404);
  });

  test('an inactive agent cannot use a previously issued cookie on ticket routes', async () => {
    await User.updateOne({ _id: agent.id }, { isActive: false });
    await agent.api.get(url).expect(401);
    await agent.api.patch(url).send({ status: 'In Progress' }).expect(401);
  });
});
