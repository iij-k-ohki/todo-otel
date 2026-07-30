import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import api from './api';

const fetchMock = vi.fn<typeof fetch>();

const jsonResponse = (body: unknown, ok = true): Response =>
  ({
    ok,
    json: vi.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe('api', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('sends signup credentials as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.signup('alice', 'password123');

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123' }),
    });
  });

  test('returns the token received from login', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: 'issued-token' }));

    await expect(api.login('alice', 'password123')).resolves.toEqual({
      token: 'issued-token',
    });
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123' }),
    });
  });

  test('sends the bearer token when fetching tasks', async () => {
    const tasks = [{ id: 1, title: 'Task 1', completed: false }];
    fetchMock.mockResolvedValue(jsonResponse(tasks));

    await expect(api.getTasks('test-token')).resolves.toEqual(tasks);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/api/tasks', {
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  test('creates an incomplete task with the supplied title', async () => {
    const createdTask = { id: 2, title: 'New task', completed: false };
    fetchMock.mockResolvedValue(jsonResponse(createdTask));

    await expect(api.createTask('test-token', 'New task')).resolves.toEqual(createdTask);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-token',
      },
      body: JSON.stringify({ title: 'New task', completed: false }),
    });
  });

  test('sends an authenticated update request for a task', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.updateTask('test-token', 3, 'Existing task', true);

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/api/tasks/3', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-token',
      },
      body: JSON.stringify({ title: 'Existing task', completed: true }),
    });
  });

  test('sends an authenticated delete request for a task', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.deleteTask('test-token', 4);

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/api/tasks/4', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  test('uses the API error message for unsuccessful responses', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Invalid credentials' }, false));

    await expect(api.login('alice', 'wrong-password')).rejects.toThrow(
      'Invalid credentials',
    );
  });

  test('uses a fallback error when the API omits its error message', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, false));

    await expect(api.getTasks('test-token')).rejects.toThrow('Failed to fetch tasks');
  });
});
