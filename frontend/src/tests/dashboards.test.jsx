import { render, screen } from '@testing-library/react';
import ErrorBoundary from '../components/common/ErrorBoundary.jsx';
import { getCurrentUser } from '../services/authService.js';
import { getStats } from '../services/dashboardService.js';
import { admin, agent, customer, makeTicket, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/dashboardService.js');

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

beforeEach(() => vi.resetAllMocks());

test('a customer sees their counts and recent tickets', async () => {
  getCurrentUser.mockResolvedValue(customer);
  getStats.mockResolvedValue({ tickets, recentTickets: [makeTicket()] });
  renderApp('/');
  expect(await screen.findByText('12')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Cannot open invoices/ })).toBeInTheDocument();
});

test('an agent sees unassigned tickets and activity', async () => {
  getCurrentUser.mockResolvedValue(agent);
  getStats.mockResolvedValue({ tickets, unassigned: 7, recentActivity });
  renderApp('/');
  expect(await screen.findByText('7')).toBeInTheDocument();
  expect(screen.getByText(/changed the status from Open to Resolved/)).toBeInTheDocument();
});

test('an admin sees charts that link to the matching tickets', async () => {
  getCurrentUser.mockResolvedValue(admin);
  getStats.mockResolvedValue({
    tickets,
    users: { customers: 20, agents: 3 },
    unassigned: 7,
    byStatus: [{ value: 'In Progress', count: 4 }],
    byPriority: [{ value: 'High', count: 0 }],
    byCategory: [
      { value: 'Billing', count: 1 },
      { value: 'Technical Issue', count: 8 },
    ],
    volume: [
      { date: '2026-12-18', count: 0 },
      { date: '2026-12-19', count: 1 },
    ],
    agentWorkload: [{ _id: 'a1', name: 'Priya Nair', isActive: false, total: 2, open: 1 }],
    recentActivity,
  });
  renderApp('/');
  expect(await screen.findByRole('link', { name: 'In Progress: 4' })).toHaveAttribute(
    'href',
    '/tickets?status=In+Progress',
  );
  const categories = screen.getAllByRole('link', { name: /^(Technical Issue|Billing)/ });
  expect(categories[0]).toHaveTextContent('Technical Issue');
  expect(screen.getByText(/19.*: 1 ticket$/)).toBeInTheDocument();
  expect(screen.getByText('Inactive')).toBeInTheDocument();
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
