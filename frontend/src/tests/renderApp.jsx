import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import AuthProvider from '../context/AuthProvider.jsx';
import ThemeProvider from '../context/ThemeProvider.jsx';

export const customer = { _id: 'c1', name: 'Olivia Reyes', role: 'customer' };
export const agent = { _id: 'a1', name: 'Priya Nair', role: 'agent' };
export const admin = { _id: 'm1', name: 'Morgan Ellis', role: 'admin' };

export const makeTicket = (changes) => ({
  _id: '64b000000000000000abc123',
  title: 'Cannot open invoices',
  description: 'The invoice page shows an error.',
  category: 'Billing',
  priority: 'Medium',
  status: 'Open',
  createdBy: { _id: customer._id, name: customer.name },
  assignedTo: null,
  resolvedAt: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  activityHistory: [
    { actor: customer, action: 'created', timestamp: '2026-12-01T10:00:00.000Z' },
  ],
  ...changes,
});

// Renders the real app with its routes. Tests replace only the service functions.
export function renderApp(path = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  );
}
