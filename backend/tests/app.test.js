import request from 'supertest';
import app from '../src/app.js';
import { startTestDatabase, stopTestDatabase } from './testDatabase.js';

describe('before the database connects', () => {
  test('health check returns 503', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
  });
});

describe('with a database', () => {
  beforeAll(startTestDatabase);
  afterAll(stopTestDatabase);

  test('health check reports the API and database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { api: 'up', database: 'connected' } });
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'ROUTE_NOT_FOUND' } });
  });

  test('malformed JSON returns 400 without a stack trace', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'INVALID_JSON',
      message: 'Request body is not valid JSON',
    });
  });

  test('CORS allows only the configured client', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://evil.example');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
