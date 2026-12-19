import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';
import { AUTH_COOKIE } from '../src/utils/token.js';
import { loginAs, PASSWORD } from './helpers.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from './testDatabase.js';

const newUser = { name: 'Olivia', email: 'olivia@example.com', password: PASSWORD };
const me = (token) => request(app).get('/api/auth/me').set('Cookie', `${AUTH_COOKIE}=${token}`);

beforeAll(startTestDatabase);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

describe('registration', () => {
  test('creates a customer, sets a protected cookie and hides the password', async () => {
    const api = request.agent(app);
    const res = await api.post('/api/auth/register').send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: newUser.email, role: 'customer' });
    expect(res.body.data).not.toHaveProperty('password');
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
    await api.get('/api/auth/me').expect(200);
  });

  test('ignores a role sent by the client', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...newUser, role: 'admin' });
    expect(res.body.data.role).toBe('customer');
  });

  test('rejects a duplicate email in any letter case', async () => {
    await request(app).post('/api/auth/register').send(newUser).expect(201);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'OLIVIA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/email/);
  });

  test('reports every invalid field', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'O', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    const fields = new Set(res.body.error.details.map(({ field }) => field));
    expect(fields).toEqual(new Set(['name', 'email', 'password']));
  });
});

describe('login and sessions', () => {
  test('wrong password and unknown email give the same answer', async () => {
    await User.create(newUser);
    const login = (body) => request(app).post('/api/auth/login').send(body);
    const wrong = await login({ email: newUser.email, password: 'Wrong12345' });
    const unknown = await login({ email: 'ghost@example.com', password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('a query object cannot be used as an email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: PASSWORD });
    expect(res.status).toBe(400);
  });

  test('logout ends the session', async () => {
    const { api } = await loginAs('customer', 'Sam');
    await api.post('/api/auth/logout').expect(200);
    await api.get('/api/auth/me').expect(401);
  });

  test.each(['/api/auth/me', '/api/tickets', '/api/users', '/api/dashboard/stats'])(
    '%s requires a login',
    async (path) => {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('NOT_AUTHENTICATED');
    },
  );

  test('rejects forged, unsigned and expired tokens', async () => {
    const user = await User.create(newUser);
    const subject = String(user._id);
    const secret = process.env.JWT_SECRET;
    await me(jwt.sign({}, secret, { subject })).expect(200);
    await me(jwt.sign({}, 'some-other-secret', { subject })).expect(401);
    await me(jwt.sign({}, '', { subject, algorithm: 'none' })).expect(401);
    await me(jwt.sign({}, secret, { subject, expiresIn: -10 })).expect(401);
  });

  test('a deactivated user loses access at once and cannot log in', async () => {
    const { api, id } = await loginAs('customer', 'Sam');
    await User.updateOne({ _id: id }, { isActive: false });
    await api.get('/api/auth/me').expect(401);
    const res = await api
      .post('/api/auth/login')
      .send({ email: 'sam@example.com', password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });
});
