import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCurrentUser } from '../services/authService.js';
import * as ticketService from '../services/ticketService.js';
import { listActiveAgents, listCustomers } from '../services/userService.js';
import { admin, agent, customer, makeTicket, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/ticketService.js');
vi.mock('../services/userService.js');

const ticket = makeTicket();
const url = `/tickets/${ticket._id}`;

function openTicket(user, data = ticket) {
  getCurrentUser.mockResolvedValue(user);
  ticketService.getTicket.mockResolvedValue(data);
  renderApp(url);
  return screen.findByRole('heading', { name: data.title, level: 1 });
}

beforeEach(() => {
  vi.resetAllMocks();
  ticketService.listComments.mockResolvedValue([]);
  listActiveAgents.mockResolvedValue([agent]);
});

describe('ticket form', () => {
  beforeEach(() => getCurrentUser.mockResolvedValue(customer));

  test('reports invalid fields', async () => {
    renderApp('/tickets/new');
    await userEvent.type(await screen.findByLabelText('Title'), 'Hi');
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
    expect(screen.getByText('Must be at least 5 characters')).toBeInTheDocument();
    expect(screen.getByText('Must be at least 10 characters')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInvalid();
    expect(ticketService.createTicket).not.toHaveBeenCalled();
  });

  test('creates the ticket and opens it', async () => {
    ticketService.createTicket.mockResolvedValue(ticket);
    ticketService.getTicket.mockResolvedValue(ticket);
    renderApp('/tickets/new');
    await userEvent.type(await screen.findByLabelText('Title'), ticket.title);
    await userEvent.type(screen.getByLabelText('Description'), ticket.description);
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'Billing');
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
    expect(await screen.findByRole('heading', { name: ticket.title })).toBeInTheDocument();
    expect(ticketService.createTicket).toHaveBeenCalledWith({
      title: ticket.title,
      description: ticket.description,
      category: 'Billing',
      priority: 'Medium',
    });
  });
});

test('staff choose the customer of a new ticket', async () => {
  getCurrentUser.mockResolvedValue(agent);
  listCustomers.mockResolvedValue([{ ...customer, email: 'olivia@example.com' }]);
  ticketService.createTicket.mockResolvedValue(ticket);
  ticketService.getTicket.mockResolvedValue(ticket);
  renderApp('/tickets/new');
  await userEvent.type(await screen.findByLabelText('Title'), ticket.title);
  await userEvent.type(screen.getByLabelText('Description'), ticket.description);
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'Billing');
  await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
  expect(screen.getByText('Choose a customer', { selector: 'p' })).toBeInTheDocument();
  expect(ticketService.createTicket).not.toHaveBeenCalled();

  await userEvent.selectOptions(screen.getByLabelText('Customer'), customer._id);
  await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
  expect(ticketService.createTicket).toHaveBeenCalledWith(
    expect.objectContaining({ customerId: customer._id }),
  );
});

describe('ticket list', () => {
  test('shows tickets and moves between pages', async () => {
    getCurrentUser.mockResolvedValue(admin);
    const meta = { page: 1, limit: 10, total: 11, totalPages: 2 };
    ticketService.listTickets.mockResolvedValue({ items: [ticket], meta });
    renderApp('/tickets');
    expect(await screen.findByRole('link', { name: ticket.title })).toHaveAttribute('href', url);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(ticketService.listTickets).toHaveBeenLastCalledWith({ page: 2 });
  });
});

describe('ticket details', () => {
  test('a customer can reply but sees no staff actions', async () => {
    await openTicket(customer);
    ticketService.addComment.mockResolvedValue({
      _id: 'x1',
      author: customer,
      message: 'Any news?',
      createdAt: new Date().toISOString(),
    });
    const reply = await screen.findByLabelText('Your reply');
    await userEvent.type(reply, 'Any news?');
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(await screen.findByText('Any news?', { selector: 'p' })).toBeInTheDocument();
    expect(reply).toHaveValue('');
    expect(ticketService.addComment).toHaveBeenCalledWith(ticket._id, {
      message: 'Any news?',
      isInternal: false,
    });
    expect(screen.queryByRole('button', { name: 'Internal note' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Service level' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Actions' })).not.toBeInTheDocument();
  });

  test('staff write an internal note, which is clearly marked', async () => {
    await openTicket(admin, makeTicket({ resolutionDueAt: '2026-12-02T10:00:00.000Z' }));
    ticketService.addComment.mockResolvedValue({
      _id: 'x2',
      author: admin,
      message: 'Check the contract first',
      isInternal: true,
      createdAt: new Date().toISOString(),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Internal note' }));
    await userEvent.type(screen.getByLabelText('Your internal note'), 'Check the contract first');
    await userEvent.click(screen.getByRole('button', { name: 'Add note' }));
    const note = (await screen.findByText('Check the contract first', { selector: 'p' })).closest('li');
    expect(note).toHaveTextContent('Internal note');
    expect(ticketService.addComment.mock.lastCall[1].isInternal).toBe(true);
    expect(screen.getByRole('heading', { name: 'Service level' })).toBeInTheDocument();
  });

  test('an agent can only read an unassigned ticket', async () => {
    await openTicket(agent);
    expect(await screen.findByText('No replies yet.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Your reply')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start work' })).not.toBeInTheDocument();
  });

  test('an assigned agent moves the ticket forward', async () => {
    const mine = makeTicket({ assignedTo: { _id: agent._id, name: agent.name } });
    await openTicket(agent, mine);
    ticketService.updateTicket.mockResolvedValue({ ...mine, status: 'In Progress' });
    await userEvent.click(screen.getByRole('button', { name: 'Start work' }));
    expect(ticketService.updateTicket).toHaveBeenCalledWith(ticket._id, { status: 'In Progress' });
    expect(await screen.findByRole('button', { name: 'Mark as resolved' })).toBeInTheDocument();
  });

  test('an admin assigns an agent, and sees the error if it fails', async () => {
    await openTicket(admin);
    ticketService.assignTicket.mockRejectedValue(new Error('Choose an active support agent'));
    await userEvent.selectOptions(await screen.findByLabelText('Assigned to'), agent.name);
    expect(ticketService.assignTicket).toHaveBeenCalledWith(ticket._id, agent._id);
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose an active support agent');
  });

  test('deleting asks for confirmation first', async () => {
    await openTicket(admin);
    const emptyMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };
    ticketService.listTickets.mockResolvedValue({ items: [], meta: emptyMeta });
    await userEvent.click(screen.getByRole('button', { name: 'Delete ticket' }));
    expect(ticketService.deleteTicket).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Delete this ticket?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete ticket' }));
    expect(await screen.findByRole('heading', { name: 'All tickets' })).toBeInTheDocument();
    expect(ticketService.deleteTicket).toHaveBeenCalledWith(ticket._id);
  });

  test('a ticket the user cannot see shows a not-found page', async () => {
    getCurrentUser.mockResolvedValue(customer);
    ticketService.getTicket.mockRejectedValue(
      Object.assign(new Error('Ticket not found'), { status: 404 }),
    );
    renderApp(url);
    expect(await screen.findByRole('heading', { name: 'Ticket not found' })).toBeInTheDocument();
  });
});
