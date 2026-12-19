import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';

export const PASSWORD = 'Password123!';

export const ticketDetails = {
  title: 'Cannot open invoices',
  description: 'The invoice page shows an error every time I open it.',
  category: 'Billing',
};

// Creates a user and logs in through the real endpoint. The agent keeps the cookie.
export async function loginAs(role, name) {
  const email = `${name.toLowerCase()}@example.com`;
  const user = await User.create({ name, email, password: PASSWORD, role });
  const api = request.agent(app);
  await api.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { api, id: String(user._id) };
}
