import { apiClient, onSessionEnd } from '../services/apiClient.js';
import { getCurrentUser } from '../services/authService.js';
import { listComments } from '../services/ticketService.js';

// Replaces the network, so the real client and its error handling are tested.
function respondWith(...replies) {
  apiClient.defaults.adapter = async (config) => {
    const { status = 200, body } = replies.length > 1 ? replies.shift() : replies[0];
    const response = { status, data: body, config, headers: {} };
    if (status < 400) return response;
    throw Object.assign(new Error('Request failed'), { config, response });
  };
}
const failure = (status, error) => ({ status, body: { success: false, error } });

test('turns an API error into a readable error with its details', async () => {
  const details = [{ field: 'title', message: 'Too short' }];
  respondWith(failure(400, { code: 'VALIDATION_ERROR', message: 'Some fields are invalid', details }));
  await expect(apiClient.get('/x')).rejects.toMatchObject({
    status: 400,
    message: 'Some fields are invalid',
    details,
  });
});

test('explains when the server cannot be reached', async () => {
  apiClient.defaults.adapter = async () => {
    throw new Error('ECONNREFUSED');
  };
  await expect(apiClient.get('/x')).rejects.toThrow(/Could not reach the server/);
});

test('announces the end of a session, but not a wrong password', async () => {
  const handler = vi.fn();
  const stop = onSessionEnd(handler);
  respondWith(failure(401, { code: 'INVALID_CREDENTIALS', message: 'Incorrect' }));
  await expect(apiClient.post('/auth/login')).rejects.toThrow('Incorrect');
  expect(handler).not.toHaveBeenCalled();

  respondWith(failure(401, { code: 'NOT_AUTHENTICATED', message: 'Please log in' }));
  expect(await getCurrentUser()).toBeNull();
  expect(handler).toHaveBeenCalledOnce();
  stop();
});

test('reads every page of a long conversation', async () => {
  respondWith(
    { body: { data: ['a', 'b'], meta: { totalPages: 2 } } },
    { body: { data: ['c'], meta: { totalPages: 2 } } },
  );
  expect(await listComments('t1')).toEqual(['a', 'b', 'c']);
});
