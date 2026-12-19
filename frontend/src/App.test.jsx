import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { getHealth } from './services/healthService.js';

vi.mock('./services/healthService.js', () => ({ getHealth: vi.fn() }));

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

beforeEach(() => vi.resetAllMocks());

test('shows a loading state, then the live service status', async () => {
  getHealth.mockResolvedValue({ api: 'up', database: 'connected' });
  renderAt('/');
  expect(screen.getByRole('status')).toHaveTextContent('Checking services');
  expect(await screen.findByText('Connected')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('shows an error and recovers after a retry', async () => {
  getHealth.mockRejectedValueOnce(new Error('The database is not connected'));
  getHealth.mockResolvedValueOnce({ api: 'up', database: 'connected' });
  renderAt('/');
  expect(await screen.findByRole('alert')).toHaveTextContent('The database is not connected');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Connected')).toBeInTheDocument();
});

test('unknown addresses show the not found page', () => {
  renderAt('/nowhere');
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
});
