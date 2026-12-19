import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBoundary from '../components/common/ErrorBoundary.jsx';
import { getCurrentUser } from '../services/authService.js';
import { getStats } from '../services/dashboardService.js';
import { getAnalytics, listActivity } from '../services/insightService.js';
import { listTickets } from '../services/ticketService.js';
import { listActiveAgents } from '../services/userService.js';
import { admin, agent, customer, makeTicket, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/dashboardService.js');
vi.mock('../services/insightService.js');
vi.mock('../services/ticketService.js');
vi.mock('../services/userService.js');

const tickets = { total: 12, open: 5, inProgress: 4, resolved: 2, closed: 1 };
const recentActivity = [
  {
    ticketId: 't1',
    title: 'Cannot open invoices',
    actor: 'Priya Nair',
    action: 'status_changed',
    from: 'Open',
    to: 'Resolved',
    timestamp: new Date().toISOString(),
  },
];

const late = makeTicket({ dueAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() });

beforeEach(() => vi.resetAllMocks());

test('a customer sees their counts and recent tickets', async () => {
  getCurrentUser.mockResolvedValue(customer);
  getStats.mockResolvedValue({ tickets, recentTickets: [makeTicket()] });
  renderApp('/');
  expect(await screen.findByText('12')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Cannot open invoices/ })).toBeInTheDocument();
});

test('an agent sees their deadlines, unassigned tickets and activity', async () => {
  getCurrentUser.mockResolvedValue(agent);
  getStats.mockResolvedValue({ tickets, unassigned: 7, overdue: 3, recentActivity });
  listTickets.mockResolvedValue({ items: [late] });
  renderApp('/');
  expect(await screen.findByRole('link', { name: /Unassigned\s*7/ })).toBeInTheDocument();
  expect(screen.getByText(/changed the status from Open to Resolved/)).toBeInTheDocument();
  expect(await screen.findByText('Overdue by 2h')).toBeInTheDocument();
  expect(listTickets).toHaveBeenCalledWith(expect.objectContaining({ assignedTo: 'me' }));
});

describe('admin', () => {
  beforeEach(() => {
    getCurrentUser.mockResolvedValue(admin);
    listActiveAgents.mockResolvedValue([agent]);
    listActivity.mockResolvedValue({ items: recentActivity });
    listTickets.mockResolvedValue({ items: [late] });
    getAnalytics.mockResolvedValue({
      summary: {
        created: 12,
        resolutionRate: 60,
        avgResponseHours: 1.5,
        resolved: 6,
        avgResolutionHours: 30,
        slaMet: null,
      },
      previous: { created: 8, resolutionRate: 70 },
      now: { unassigned: 7, overdue: 2 },
      trend: [
        { date: '2026-12-18', created: 1, resolved: 0 },
        { date: '2026-12-19', created: 4, resolved: 2 },
      ],
      byStatus: [{ value: 'In Progress', count: 4 }],
      byPriority: [{ value: 'High', count: 0 }],
      byCategory: [
        { value: 'Billing', count: 1 },
        { value: 'Technical Issue', count: 8 },
      ],
      agents: [
        {
          _id: 'a1',
          name: 'Priya Nair',
          isActive: false,
          active: 2,
          overdue: 1,
          resolved: 5,
          avgResolutionHours: null,
          slaMet: 80,
        },
      ],
    });
  });

  test('sees key figures, changes and charts that link to the tickets they count', async () => {
    renderApp('/');
    const slice = await screen.findByRole('link', { name: 'In Progress: 4' });
    expect(slice.getAttribute('href')).toMatch(/^\/tickets\?status=In\+Progress&created=/);
    expect(screen.getByText('+50%')).toBeInTheDocument();
    expect(screen.getByText('-10 pts')).toHaveClass('change--bad');
    expect(screen.getByRole('link', { name: /^Overdue\s*2/ })).toHaveAttribute(
      'href',
      '/tickets?queue=overdue',
    );
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  test('reads the line chart with the keyboard', async () => {
    renderApp('/analytics');
    const chart = await screen.findByRole('group', { name: /^Created and resolved/ });
    chart.focus();
    await userEvent.keyboard('{ArrowLeft}');
    const tooltip = within(chart).getByRole('status');
    expect(tooltip).toHaveTextContent(/18.*Created 1.*Resolved 0/);
    await userEvent.keyboard('{ArrowRight}');
    expect(tooltip).toHaveTextContent(/19.*Created 4.*Resolved 2/);
  });

  test('analytics follow the chosen period, and missing averages are not shown as zero', async () => {
    renderApp('/analytics');
    expect(await screen.findByText('1h 30m')).toBeInTheDocument();
    expect(screen.getByText('Resolved on time').parentElement).toHaveTextContent('–');
    const categories = screen.getAllByRole('link', { name: /^(Technical Issue|Billing)/ });
    expect(categories[0]).toHaveTextContent('Technical Issue');

    await userEvent.click(screen.getByRole('button', { name: '7 days' }));
    const { from, to } = getAnalytics.mock.lastCall[0];
    expect((new Date(to) - new Date(from)) / 86_400_000).toBe(6);
  });
});

test('a crash while drawing shows a message instead of a blank page', () => {
  const Broken = () => {
    throw new Error('broken component');
  };
  // React reports the caught error to the console, which is expected here.
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  consoleError.mockRestore();
});
