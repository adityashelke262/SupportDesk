import { SlaPolicy, Ticket } from '../src/models/index.js';
import { nextDeadline } from '../src/services/slaService.js';
import { loginAs, ticketDetails } from './helpers.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

const HOUR = 60 * 60 * 1000;
let admin, agent, customer;

beforeAll(async () => {
  await startTestDatabase();
  [admin, agent, customer] = await Promise.all([
    loginAs('admin', 'Morgan'),
    loginAs('agent', 'Priya'),
    loginAs('customer', 'Olivia'),
  ]);
});
afterEach(() => Promise.all([Ticket.deleteMany({}), SlaPolicy.deleteMany({})]));
afterAll(stopTestDatabase);

async function createTicket(fields) {
  const res = await customer.api.post('/api/tickets').send({ ...ticketDetails, ...fields });
  const { _id } = res.body.data;
  await admin.api.patch(`/api/tickets/${_id}/assign`).send({ agentId: agent.id }).expect(200);
  return { url: `/api/tickets/${_id}`, _id };
}
const hoursAfter = (from, to) => (new Date(to) - new Date(from)) / HOUR;

describe('deadlines', () => {
  test('a new ticket gets the targets of its priority', async () => {
    const { _id } = await createTicket({ priority: 'High' });
    const ticket = await Ticket.findById(_id);
    expect(hoursAfter(ticket.createdAt, ticket.firstResponseDueAt)).toBe(4);
    expect(hoursAfter(ticket.createdAt, ticket.resolutionDueAt)).toBe(24);
    expect(ticket.dueAt).toEqual(ticket.firstResponseDueAt);
  });

  test('only the first public staff reply counts as the first response', async () => {
    const { url, _id } = await createTicket();
    const reply = (api, body) => api.post(`${url}/comments`).send(body).expect(201);

    await reply(customer.api, { message: 'Any news?' });
    await reply(agent.api, { message: 'Checking the logs', isInternal: true });
    expect((await Ticket.findById(_id)).firstRespondedAt).toBeNull();

    await reply(agent.api, { message: 'We are looking into it' });
    const answered = await Ticket.findById(_id);
    expect(answered.firstRespondedAt).not.toBeNull();
    expect(answered.dueAt).toEqual(answered.resolutionDueAt);

    await reply(agent.api, { message: 'Still looking' });
    expect((await Ticket.findById(_id)).firstRespondedAt).toEqual(answered.firstRespondedAt);
  });

  test('a new priority moves the deadlines, measured from the same start', async () => {
    const { url, _id } = await createTicket({ priority: 'Low' });
    await agent.api.patch(url).send({ priority: 'Critical' }).expect(200);
    const ticket = await Ticket.findById(_id);
    expect(hoursAfter(ticket.createdAt, ticket.firstResponseDueAt)).toBe(1);
    expect(hoursAfter(ticket.createdAt, ticket.resolutionDueAt)).toBe(4);
  });

  test('resolving stops the clock and reopening restarts it', async () => {
    const { url, _id } = await createTicket();
    const created = new Date(Date.now() - 100 * HOUR);
    await Ticket.collection.updateOne(
      { _id: (await Ticket.findById(_id))._id },
      { $set: { createdAt: created, slaStartedAt: created, status: 'In Progress' } },
    );
    await agent.api.patch(url).send({ status: 'Resolved' }).expect(200);
    expect((await Ticket.findById(_id)).dueAt).toBeNull();

    await customer.api.patch(url).send({ status: 'Open' }).expect(200);
    const reopened = await Ticket.findById(_id);
    expect(hoursAfter(reopened.slaStartedAt, reopened.resolutionDueAt)).toBe(72);
    expect(reopened.resolutionDueAt.getTime()).toBeGreaterThan(Date.now());
  });

  test('a finished or unmeasured ticket has no next deadline', () => {
    const due = new Date();
    expect(nextDeadline({ status: 'Closed', resolutionDueAt: due })).toBeNull();
    expect(nextDeadline({ status: 'Open' })).toBeNull();
  });
});

describe('queues', () => {
  const past = new Date(Date.now() - HOUR);
  const future = new Date(Date.now() + HOUR);
  const titles = async (query) =>
    (await admin.api.get(`/api/tickets?${query}`).expect(200)).body.data.map((t) => t.title);

  beforeEach(() =>
    Ticket.insertMany(
      [
        { title: 'Late one', priority: 'Low', dueAt: past },
        { title: 'Urgent one', priority: 'Critical', dueAt: future },
        { title: 'Finished one', priority: 'Critical', status: 'Closed' },
      ].map((fields) => ({ ...ticketDetails, createdBy: customer.id, ...fields })),
    ),
  );

  test('filter active, urgent and overdue tickets, and sort by deadline', async () => {
    expect(await titles('queue=overdue')).toEqual(['Late one']);
    expect(await titles('queue=urgent')).toEqual(['Urgent one']);
    expect(await titles('queue=active&sort=due')).toEqual(['Late one', 'Urgent one']);
    await admin.api.get('/api/tickets?queue=other').expect(400);
  });

  test('dates filter by creation day and must be given together and in order', async () => {
    const day = (offset) => new Date(Date.now() + offset * 24 * HOUR).toISOString().slice(0, 10);
    expect(await titles(`from=${day(0)}&to=${day(0)}`)).toHaveLength(3);
    expect(await titles(`from=${day(-2)}&to=${day(-1)}`)).toHaveLength(0);
    await admin.api.get(`/api/tickets?from=${day(0)}`).expect(400);
    await admin.api.get(`/api/tickets?from=${day(0)}&to=${day(-1)}`).expect(400);
  });
});

describe('targets', () => {
  const url = '/api/sla-policies';

  test('an administrator changes a target, and only new deadlines use it', async () => {
    const before = await createTicket({ priority: 'High' });
    const res = await admin.api.patch(`${url}/High`).send({ responseHours: 2, resolutionHours: 10 });
    expect(res.body.data).toEqual({ priority: 'High', responseHours: 2, resolutionHours: 10 });

    const after = await createTicket({ priority: 'High' });
    const hours = async ({ _id }) => {
      const ticket = await Ticket.findById(_id);
      return hoursAfter(ticket.createdAt, ticket.resolutionDueAt);
    };
    expect([await hours(before), await hours(after)]).toEqual([24, 10]);
    expect((await admin.api.get(url)).body.data).toHaveLength(4);
  });

  test('invalid targets are rejected', async () => {
    const send = (priority, body) => admin.api.patch(`${url}/${priority}`).send(body).expect(400);
    await send('High', { responseHours: 0, resolutionHours: 10 });
    await send('High', { responseHours: 12, resolutionHours: 10 });
    await send('High', { responseHours: 1.5, resolutionHours: 10 });
    await send('Urgent', { responseHours: 1, resolutionHours: 10 });
  });

  test('only administrators can read or change them', async () => {
    for (const { api } of [agent, customer]) {
      await api.get(url).expect(403);
      await api.patch(`${url}/High`).send({ responseHours: 1, resolutionHours: 1 }).expect(403);
    }
  });
});
