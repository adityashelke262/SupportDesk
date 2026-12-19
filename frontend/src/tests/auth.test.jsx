import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authService from '../services/authService.js';
import { getStats } from '../services/dashboardService.js';
import { listTickets } from '../services/ticketService.js';
import { customer, renderApp } from './renderApp.jsx';

vi.mock('../services/authService.js');
vi.mock('../services/dashboardService.js');
vi.mock('../services/ticketService.js');

const counts = { total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0 };
const emptyPage = { items: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } };
const heading = (name) => screen.findByRole('heading', { name, level: 1 });
const button = (name) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.resetAllMocks();
  authService.getCurrentUser.mockResolvedValue(null);
  getStats.mockResolvedValue({ tickets: counts, recentTickets: [] });
  listTickets.mockResolvedValue(emptyPage);
});

describe('session check', () => {
  test('shows loading first, then login for visitors', async () => {
    renderApp('/');
    expect(screen.getByRole('status')).toHaveTextContent('Loading SupportDesk');
    expect(await heading('Welcome back')).toBeInTheDocument();
  });

  test('a server failure shows an error that can be retried', async () => {
    authService.getCurrentUser.mockRejectedValueOnce(new Error('Could not reach the server'));
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
    await userEvent.click(button('Try again'));
    expect(await heading('Welcome back')).toBeInTheDocument();
  });

  test('a logged-in user skips the login page', async () => {
    authService.getCurrentUser.mockResolvedValue(customer);
    renderApp('/login');
    expect(await heading('Dashboard')).toBeInTheDocument();
  });
});

describe('login', () => {
  test('empty fields are reported without contacting the server', async () => {
    renderApp('/login');
    await heading('Welcome back');
    await userEvent.click(button('Log in'));
    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(authService.login).not.toHaveBeenCalled();
  });

  test('shows the server message for wrong details', async () => {
    authService.login.mockRejectedValue(new Error('Incorrect email or password'));
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'olivia@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(button('Log in'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
  });

  test('returns to the page the visitor first asked for', async () => {
    authService.login.mockResolvedValue(customer);
    renderApp('/tickets');
    await userEvent.type(await screen.findByLabelText('Email'), 'olivia@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!');
    await userEvent.click(button('Log in'));
    expect(await heading('My tickets')).toBeInTheDocument();
  });

  test('logging out returns to login', async () => {
    authService.getCurrentUser.mockResolvedValue(customer);
    authService.logout.mockResolvedValue();
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await heading('Welcome back')).toBeInTheDocument();
  });
});

describe('registration', () => {
  async function fillIn({ password, confirm }) {
    renderApp('/register');
    await userEvent.type(await screen.findByLabelText('Full name'), 'Olivia Reyes');
    await userEvent.type(screen.getByLabelText('Email'), 'olivia@example.com');
    await userEvent.type(screen.getByLabelText('Password'), password);
    await userEvent.type(screen.getByLabelText('Confirm password'), confirm);
    await userEvent.click(button('Create account'));
  }

  test('rejects weak and mismatched passwords', async () => {
    await fillIn({ password: 'password', confirm: 'different' });
    expect(screen.getByText('Must contain a letter and a number')).toBeInTheDocument();
    expect(screen.getByText('The passwords do not match')).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  test('shows field errors from the server beside the input', async () => {
    const details = [{ field: 'email', message: 'Enter a valid email' }];
    authService.register.mockRejectedValue(
      Object.assign(new Error('Some fields are invalid'), { details }),
    );
    await fillIn({ password: 'Password123!', confirm: 'Password123!' });
    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
  });

  test('a new customer lands on the dashboard', async () => {
    authService.register.mockResolvedValue(customer);
    await fillIn({ password: 'Password123!', confirm: 'Password123!' });
    expect(await heading('Dashboard')).toBeInTheDocument();
  });
});

test.each(['/users', '/unassigned', '/board', '/analytics', '/sla', '/nowhere'])('a customer cannot open %s', async (path) => {
  authService.getCurrentUser.mockResolvedValue(customer);
  renderApp(path);
  expect(await heading('Page not found')).toBeInTheDocument();
});
