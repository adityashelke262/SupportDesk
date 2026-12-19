import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCurrentUser } from '../services/authService.js';
import { listTickets } from '../services/ticketService.js';
import * as userService from '../services/userService.js';
import { admin, agent, customer, makeTicket, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/ticketService.js');
vi.mock('../services/userService.js');

const pageOf = (items, meta) => ({
  items,
  meta: { page: 1, limit: 10, total: items.length, totalPages: 1, ...meta },
});
const ticket = makeTicket();
const lastQuery = () => listTickets.mock.lastCall[0];

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUser.mockResolvedValue(admin);
  userService.listActiveAgents.mockResolvedValue([agent]);
  listTickets.mockResolvedValue(pageOf([ticket]));
});

describe('ticket filters', () => {
  test('come from the address, and invalid ones are ignored', async () => {
    renderApp('/tickets?status=Open&priority=Urgent&page=abc&hack=1&__proto__=1&constructor=1');
    await screen.findByText(ticket.title);
    expect(lastQuery()).toEqual({ status: 'Open', page: 1 });
    expect(screen.getByLabelText('Status')).toHaveValue('Open');
  });

  test('combine, return to page 1 and can be cleared', async () => {
    renderApp('/tickets?page=2');
    await screen.findByText(ticket.title);
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Open');
    await waitFor(() => expect(lastQuery()).toEqual({ status: 'Open', page: 1 }));
    await userEvent.type(screen.getByRole('searchbox'), ' invoice {enter}');
    await waitFor(() =>
      expect(lastQuery()).toEqual({ status: 'Open', search: 'invoice', page: 1 }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(lastQuery()).toEqual({ page: 1 }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  test('an admin can filter by agent', async () => {
    renderApp('/tickets');
    await screen.findByRole('option', { name: agent.name });
    expect(screen.getByRole('option', { name: 'Unassigned' })).toBeInTheDocument();
  });

  test('an agent cannot replace the fixed assignment filter', async () => {
    getCurrentUser.mockResolvedValue(agent);
    renderApp('/tickets?assignedTo=unassigned');
    await screen.findByText(ticket.title);
    expect(lastQuery()).toEqual({ assignedTo: 'me', page: 1 });
  });

  test('old results stay visible while new ones load', async () => {
    renderApp('/tickets');
    await screen.findByText(ticket.title);
    listTickets.mockReturnValue(new Promise(() => {}));
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Closed');
    expect(screen.getByText(ticket.title).closest('[aria-busy]')).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});

describe('empty lists explain themselves', () => {
  test('nothing matches the filters', async () => {
    listTickets.mockResolvedValue(pageOf([]));
    renderApp('/tickets?status=Closed');
    expect(await screen.findByText('No tickets match these filters.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show all tickets' }));
    expect(await screen.findByText('There are no tickets yet.')).toBeInTheDocument();
  });

  test('a page past the end offers a way back', async () => {
    listTickets.mockResolvedValueOnce(pageOf([], { page: 9, total: 1 }));
    renderApp('/tickets?page=9');
    await userEvent.click(await screen.findByRole('button', { name: 'Go to the first page' }));
    expect(await screen.findByText(ticket.title)).toBeInTheDocument();
  });

  test('a customer without tickets is invited to create one', async () => {
    getCurrentUser.mockResolvedValue(customer);
    listTickets.mockResolvedValue(pageOf([]));
    renderApp('/tickets');
    expect(await screen.findByText('You have not created any tickets yet.')).toBeInTheDocument();
  });

  test('a failed request can be retried', async () => {
    listTickets.mockRejectedValueOnce(new Error('Could not reach the server'));
    renderApp('/tickets');
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(ticket.title)).toBeInTheDocument();
  });
});

describe('user management', () => {
  const sam = { _id: 'c2', name: 'Sam', email: 'sam@example.com', role: 'customer', isActive: true };

  test('filters by role and protects the own account', async () => {
    const me = { ...admin, email: 'admin@example.com', isActive: true };
    userService.listUsers.mockResolvedValue(pageOf([me, sam]));
    renderApp('/users');
    expect(await screen.findByText('This is you')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'Support agent');
    await waitFor(() =>
      expect(userService.listUsers).toHaveBeenLastCalledWith({ role: 'agent', page: 1 }),
    );
  });

  test('deactivates after confirmation, and keeps the window open on failure', async () => {
    userService.listUsers.mockResolvedValue(pageOf([sam]));
    userService.setUserStatus.mockRejectedValueOnce(new Error('Server is busy'));
    userService.setUserStatus.mockResolvedValueOnce({ ...sam, isActive: false });
    renderApp('/users');
    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate Sam' }));
    const dialog = screen.getByRole('dialog');
    const confirm = () => within(dialog).getByRole('button', { name: 'Deactivate' });
    await userEvent.click(confirm());
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Server is busy');
    await userEvent.click(confirm());
    expect(await screen.findByRole('button', { name: 'Activate Sam' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
