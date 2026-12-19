import { getTicketPermissions } from '../utils/ticketPermissions.js';
import { admin, agent, customer, makeTicket } from './renderApp.jsx';

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const mine = { assignedTo: { _id: agent._id } };
const statuses = (user, changes) => getTicketPermissions(user, makeTicket(changes)).statuses;

test('customers can reopen resolved tickets for 7 days', () => {
  expect(statuses(customer, { status: 'Resolved', resolvedAt: daysAgo(6) })).toEqual(['Open']);
  expect(statuses(customer, { status: 'Resolved', resolvedAt: daysAgo(8) })).toEqual([]);
  expect(statuses(customer, { status: 'Open' })).toEqual([]);
});

test('agents act only on their own tickets and cannot reopen closed ones', () => {
  expect(statuses(agent, mine)).toEqual(['In Progress']);
  expect(statuses(agent, {})).toEqual([]);
  expect(statuses(agent, { ...mine, status: 'Closed' })).toEqual([]);
  expect(statuses(admin, { status: 'Closed' })).toEqual(['Open']);
});

test('closed tickets cannot be changed, even by an admin', () => {
  expect(getTicketPermissions(admin, makeTicket({ status: 'Closed' }))).toMatchObject({
    canReply: false,
    canEditDetails: false,
    canChangePriority: false,
    canAssign: false,
    canDelete: true,
  });
});
