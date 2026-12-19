import express from 'express';
import request from 'supertest';
import app from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { createLimiter } from '../src/middleware/rateLimiter.js';

test('writes from another website are rejected', async () => {
  const logout = (origin) => request(app).post('/api/auth/logout').set('Origin', origin);
  const res = await logout('http://evil.example');
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  await logout(process.env.CLIENT_URL).expect(200);
});

test('private responses are never cached', async () => {
  const res = await request(app).get('/api/auth/me');
  expect(res.headers['cache-control']).toBe('no-store');
});

test.each([
  [
    'an unknown character set',
    (api) => api.post('/api/auth/login').set('Content-Type', 'application/json; charset=bogus').send('{}'),
    415,
  ],
  [
    'an unknown encoding',
    (api) => api.post('/api/auth/login').set('Content-Encoding', 'bogus').send({}),
    415,
  ],
])('%s is the client\'s error, not a server failure', async (_name, send, status) => {
  const res = await send(request(app));
  expect(res.status).toBe(status);
  expect(res.body.error.code).toBe('BAD_REQUEST');
});

test('the limiter counts failures, not successes', async () => {
  const limited = express();
  limited.use(createLimiter({ limit: 2, skipSuccessfulRequests: true }));
  limited.get('/good', (_req, res) => res.sendStatus(200));
  limited.get('/bad', (_req, res) => res.sendStatus(401));
  limited.use(errorHandler);

  for (let i = 0; i < 4; i += 1) await request(limited).get('/good').expect(200);
  await request(limited).get('/bad').expect(401);
  await request(limited).get('/bad').expect(401);
  const res = await request(limited).get('/bad');
  expect(res.status).toBe(429);
  expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
});
