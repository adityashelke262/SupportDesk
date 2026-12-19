import { Comment, Notification, Ticket } from '../src/models/index.js';
import { loginAs, ticketDetails } from './helpers.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

const SECRET = 'The customer is on the refund watch list';
let admin, agent, otherAgent, customer, stranger, url, ticketId;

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
beforeEach(async () => {
  const ticket = await Ticket.create({
    ...ticketDetails,
    createdBy: customer.id,
    assignedTo: agent.id,
  });
  ticketId = String(ticket._id);
  url = `/api/tickets/${ticketId}`;
});
afterEach(() =>
  Promise.all([Ticket, Comment, Notification].map((model) => model.deleteMany({}))),
);
afterAll(stopTestDatabase);

const comment = (api, body) => api.post(`${url}/comments`).send(body);
const note = () => comment(agent.api, { message: SECRET, isInternal: true }).expect(201);
const inbox = async ({ api }, query = '') =>
  (await api.get(`/api/notifications${query}`).expect(200)).body.data;

describe('internal notes', () => {
  test('staff see them', async () => {
    await note();
    const res = await admin.api.get(`${url}/comments`);
    expect(res.body.data[0]).toMatchObject({ message: SECRET, isInternal: true });
  });

  test('nothing a customer can request reveals one', async () => {
    const before = (await customer.api.get(url)).body.data;
    await comment(agent.api, { message: 'Hello Olivia' }).expect(201);
    const { updatedAt } = (await customer.api.get(url)).body.data;
    await note();

    const list = await customer.api.get(`${url}/comments`);
    expect(list.body.data.map(({ message }) => message)).toEqual(['Hello Olivia']);
    // The number of comments would reveal it too.
    expect(list.body.meta.total).toBe(1);

    // So would a ticket that suddenly changed.
    const after = (await customer.api.get(url)).body.data;
    expect(after.updatedAt).toBe(updatedAt);
    expect(after.activityHistory).toEqual(before.activityHistory);

    const everything = await Promise.all(
      ['/api/tickets', '/api/dashboard/stats', '/api/notifications', url].map((path) =>
        customer.api.get(path),
      ),
    );
    const text = JSON.stringify(everything.map((res) => res.body));
    expect(text).not.toContain(SECRET);
    expect(text).not.toMatch(/internal_note|noted/);
  });

  test('a customer cannot write one, and neither can an unrelated agent', async () => {
    await comment(customer.api, { message: 'Hi', isInternal: true }).expect(403);
    await comment(otherAgent.api, { message: 'Hi', isInternal: true }).expect(404);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe('notifications', () => {
  test('a reply reaches the other side, but never its author', async () => {
    await comment(agent.api, { message: 'Hello' }).expect(201);
    await comment(customer.api, { message: 'Hi there' }).expect(201);

    const [forCustomer] = await inbox(customer);
    expect(forCustomer).toMatchObject({
      type: 'reply',
      ticketId,
      ticketTitle: ticketDetails.title,
      actor: { name: 'Priya' },
    });
    expect(await inbox(customer)).toHaveLength(1);
    expect(await inbox(agent)).toHaveLength(1);
  });

  test('creation, assignment, status changes and notes reach the right people', async () => {
    await customer.api.post('/api/tickets').send(ticketDetails).expect(201);
    expect((await inbox(admin)).map((n) => n.type)).toEqual(['ticket_created']);

    await admin.api.patch(`${url}/assign`).send({ agentId: otherAgent.id }).expect(200);
    expect((await inbox(otherAgent)).map((n) => n.type)).toEqual(['assigned']);

    await otherAgent.api.patch(url).send({ status: 'In Progress' }).expect(200);
    expect((await inbox(customer))[0]).toMatchObject({
      type: 'status_changed',
      status: 'In Progress',
    });

    await comment(admin.api, { message: SECRET, isInternal: true }).expect(201);
    expect((await inbox(otherAgent))[0].type).toBe('internal_note');
    expect(await inbox(customer)).toHaveLength(1);
  });

  test('people read and change only their own', async () => {
    await comment(agent.api, { message: 'One' }).expect(201);
    await comment(agent.api, { message: 'Two' }).expect(201);
    const [first] = await inbox(customer);
    const count = async () =>
      (await customer.api.get('/api/notifications/unread-count')).body.data.count;

    await stranger.api.patch(`/api/notifications/${first._id}/read`).expect(404);
    await stranger.api.patch('/api/notifications/read-all').expect(200);
    expect(await count()).toBe(2);

    await customer.api.patch(`/api/notifications/${first._id}/read`).expect(200);
    expect(await count()).toBe(1);
    expect(await inbox(customer, '?unread=true')).toHaveLength(1);

    await customer.api.patch('/api/notifications/read-all').expect(200);
    expect(await count()).toBe(0);
  });

  test('deleting a ticket removes its notifications', async () => {
    await comment(agent.api, { message: 'One' }).expect(201);
    await admin.api.delete(url).expect(200);
    expect(await Notification.countDocuments()).toBe(0);
  });
});
