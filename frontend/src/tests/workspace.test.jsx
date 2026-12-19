import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authService from '../services/authService.js';
import * as notificationService from '../services/notificationService.js';
import * as slaService from '../services/slaService.js';
import { getTicket, listComments, listTickets, updateTicket } from '../services/ticketService.js';
import { growth, pointChange } from '../utils/compare.js';
import { formatDuration } from '../utils/format.js';
import { parsePeriod } from '../utils/period.js';
import { describeTicketDeadline } from '../utils/sla.js';
import { admin, agent, customer, makeTicket, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/slaService.js');
vi.mock('../services/ticketService.js');

const page = (items) => ({
  items,
  meta: { page: 1, limit: 10, total: items.length, totalPages: items.length ? 1 : 0 },
});
const mine = makeTicket({ assignedTo: { _id: agent._id, name: agent.name } });

beforeEach(() => vi.resetAllMocks());

describe('board', () => {
  const column = (name) => screen.findByRole('region', { name });

  beforeEach(() => {
    authService.getCurrentUser.mockResolvedValue(agent);
    listTickets.mockImplementation(async ({ status }) => page(status === 'Open' ? [mine] : []));
  });

  test('an agent moves a ticket with the menu, which offers only allowed steps', async () => {
    updateTicket.mockReturnValue(new Promise(() => {}));
    renderApp('/board');
    const menu = await screen.findByLabelText(`Move ${mine.title}`);
    expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Move to…',
      'In Progress',
    ]);
    await userEvent.selectOptions(menu, 'In Progress');
    // The card moves before the server has answered.
    expect(within(await column('In Progress')).getByText(mine.title)).toBeInTheDocument();
    expect(updateTicket).toHaveBeenCalledWith(mine._id, { status: 'In Progress' });
    expect(listTickets.mock.calls.every(([query]) => query.assignedTo === 'me')).toBe(true);
  });

  test('a failed move puts the ticket back and explains why', async () => {
    updateTicket.mockRejectedValue(new Error('Someone else just changed this ticket.'));
    renderApp('/board');
    await userEvent.selectOptions(
      await screen.findByLabelText(`Move ${mine.title}`),
      'In Progress',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else just changed');
    const open = await column('Open');
    await waitFor(() => expect(within(open).getByText(mine.title)).toBeInTheDocument());
  });
});

describe('notifications', () => {
  const entry = {
    _id: 'n1',
    type: 'status_changed',
    status: 'Resolved',
    actor: { name: agent.name },
    ticketId: mine._id,
    ticketTitle: mine.title,
    createdAt: new Date().toISOString(),
    readAt: null,
  };

  beforeEach(() => {
    authService.getCurrentUser.mockResolvedValue(customer);
    notificationService.listNotifications.mockResolvedValue(page([entry]));
    notificationService.markRead.mockResolvedValue({});
    notificationService.markAllRead.mockResolvedValue();
  });

  test('are counted in the top bar and described in the list', async () => {
    renderApp('/notifications');
    expect(await screen.findByText(/changed the status to Resolved/)).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'Notifications, 3 unread' }),
    ).toBeInTheDocument();
  });

  test('opening one marks it as read', async () => {
    getTicket.mockResolvedValue(mine);
    listComments.mockResolvedValue([]);
    renderApp('/notifications');
    await userEvent.click(await screen.findByRole('link', { name: /changed the status/ }));
    expect(notificationService.markRead).toHaveBeenCalledWith('n1');
    expect(await screen.findByRole('heading', { name: mine.title })).toBeInTheDocument();
  });

  test('all can be marked as read', async () => {
    renderApp('/notifications');
    const button = await screen.findByRole('button', { name: 'Mark all as read' });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(notificationService.markAllRead).toHaveBeenCalled();
  });
});

describe('settings', () => {
  beforeEach(() => authService.getCurrentUser.mockResolvedValue(customer));

  test('a new name appears everywhere at once', async () => {
    authService.updateProfile.mockResolvedValue({ ...customer, name: 'Olivia Stone' });
    renderApp('/settings');
    const name = await screen.findByLabelText('Full name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Olivia Stone');
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByText('Olivia Stone')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  test('a wrong current password is shown beside the field', async () => {
    const details = [{ field: 'currentPassword', message: 'Incorrect password' }];
    authService.changePassword.mockRejectedValue(
      Object.assign(new Error('Your current password is incorrect'), { details }),
    );
    renderApp('/settings');
    await userEvent.type(await screen.findByLabelText('Current password'), 'wrong');
    await userEvent.type(screen.getByLabelText('New password'), 'Different456');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'Different456');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Incorrect password')).toBeInTheDocument();
    expect(screen.getByLabelText('Current password')).toBeInvalid();
  });

  test('the theme changes immediately and is remembered', async () => {
    renderApp('/settings');
    await userEvent.click(await screen.findByLabelText('Dark'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(screen.getByLabelText('Light')).toBeChecked();
  });
});

test('an admin changes a service level, and impossible targets are refused', async () => {
  authService.getCurrentUser.mockResolvedValue(admin);
  slaService.listPolicies.mockResolvedValue([
    { priority: 'High', responseHours: 4, resolutionHours: 24 },
  ]);
  slaService.updatePolicy.mockResolvedValue({});
  renderApp('/sla');
  const resolution = await screen.findByLabelText('Resolution (hours)');
  const save = screen.getByRole('button', { name: 'Save' });
  await userEvent.clear(resolution);
  await userEvent.type(resolution, '2');
  await userEvent.click(save);
  expect(screen.getByText('Must not be shorter than the response time')).toBeInTheDocument();
  expect(slaService.updatePolicy).not.toHaveBeenCalled();

  await userEvent.type(resolution, '0');
  await userEvent.click(save);
  expect(slaService.updatePolicy).toHaveBeenCalledWith('High', {
    responseHours: 4,
    resolutionHours: 20,
  });
  expect(await screen.findByText('Saved')).toBeInTheDocument();
});

describe('helpers', () => {
  test('describe deadlines', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    const text = (ticket) => describeTicketDeadline(ticket, now)?.text;
    expect(text({ status: 'Open', dueAt: '2026-12-19T09:30:00Z' })).toBe('Overdue by 2h 30m');
    expect(text({ status: 'Open', dueAt: '2026-12-21T13:00:00Z' })).toBe('Due in 2d 1h');
    const done = { status: 'Closed', resolutionDueAt: '2026-12-19T09:00:00Z' };
    expect(text({ ...done, resolvedAt: '2026-12-19T09:00:00Z' })).toBe('Met');
    expect(text({ ...done, resolvedAt: '2026-12-19T09:01:00Z' })).toBe('Missed');
    expect(text({ status: 'Open' })).toBeUndefined();
  });

  test('format durations and compare periods', () => {
    expect(formatDuration(20_000)).toBe('1m');
    expect(formatDuration(48 * 3_600_000)).toBe('2d');
    expect([growth(12, 8), growth(5, 0), pointChange(60, 70), pointChange(60, null)]).toEqual([
      50,
      null,
      -10,
      null,
    ]);
  });

  test('refuse impossible periods', () => {
    expect(parsePeriod('2026-12-01..2026-12-07')).toEqual({ from: '2026-12-01', to: '2026-12-07' });
    for (const text of ['2026-12-07..2026-12-01', '2026-13-01..2026-13-02', 'x', '2026-12-01']) {
      expect(parsePeriod(text)).toBeNull();
    }
  });
});
