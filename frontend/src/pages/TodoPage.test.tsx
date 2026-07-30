import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import api from '../services/api';
import TodoPage from './TodoPage';

vi.mock('../services/api', () => ({
  default: {
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

const renderTodoPage = () =>
  render(
    <AuthProvider>
      <TodoPage />
    </AuthProvider>,
  );

describe('TodoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('token', 'test-token');
    mockedApi.getTasks.mockResolvedValue([]);
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('fetches and renders tasks for the authenticated user', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Fetched task', completed: false },
    ]);

    renderTodoPage();

    expect(await screen.findByText('Fetched task')).toBeInTheDocument();
    expect(mockedApi.getTasks).toHaveBeenCalledWith('test-token');
  });

  test('does not fetch tasks without a token', async () => {
    localStorage.removeItem('token');

    renderTodoPage();

    await waitFor(() => expect(mockedApi.getTasks).not.toHaveBeenCalled());
  });

  test('reports an error when fetching tasks fails', async () => {
    mockedApi.getTasks.mockRejectedValue(new Error('network unavailable'));

    renderTodoPage();

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        'Failed to fetch tasks: network unavailable',
      ),
    );
  });

  test('adds a created task to the list', async () => {
    mockedApi.createTask.mockResolvedValue({
      id: 2,
      title: 'Created task',
      completed: false,
    });
    renderTodoPage();

    fireEvent.change(screen.getByPlaceholderText('Add new todo'), {
      target: { value: 'Created task' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Todo' }));

    expect(await screen.findByText('Created task')).toBeInTheDocument();
    expect(mockedApi.createTask).toHaveBeenCalledWith('test-token', 'Created task');
  });

  test('keeps the list unchanged when creating a task fails', async () => {
    mockedApi.createTask.mockRejectedValue(new Error('create failed'));
    renderTodoPage();

    fireEvent.change(screen.getByPlaceholderText('Add new todo'), {
      target: { value: 'Rejected task' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Todo' }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Failed to add task: create failed'),
    );
    expect(screen.queryByText('Rejected task')).not.toBeInTheDocument();
  });

  test('keeps the task title when toggling its completed state', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Keep this title', completed: false },
    ]);
    mockedApi.updateTask.mockResolvedValue();

    renderTodoPage();

    await screen.findByText('Keep this title');
    fireEvent.click(screen.getByRole('checkbox'));

    await waitFor(() => expect(mockedApi.updateTask).toHaveBeenCalledTimes(1));
    expect(mockedApi.updateTask.mock.calls[0]).toEqual([
      'test-token',
      1,
      'Keep this title',
      true,
    ]);
  });

  test('does not change completion state when the update fails', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Unchanged task', completed: false },
    ]);
    mockedApi.updateTask.mockRejectedValue(new Error('update failed'));
    renderTodoPage();

    await screen.findByText('Unchanged task');
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        'Failed to update task: update failed',
      ),
    );
    expect(checkbox).not.toBeChecked();
  });

  test('removes a task after it is deleted', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Delete this task', completed: false },
    ]);
    mockedApi.deleteTask.mockResolvedValue();
    renderTodoPage();

    await screen.findByText('Delete this task');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(screen.queryByText('Delete this task')).not.toBeInTheDocument(),
    );
    expect(mockedApi.deleteTask).toHaveBeenCalledWith('test-token', 1);
  });

  test('keeps a task when deleting it fails', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Retained task', completed: false },
    ]);
    mockedApi.deleteTask.mockRejectedValue(new Error('delete failed'));
    renderTodoPage();

    await screen.findByText('Retained task');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        'Failed to delete task: delete failed',
      ),
    );
    expect(screen.getByText('Retained task')).toBeInTheDocument();
  });

  test('filters active and completed tasks', async () => {
    mockedApi.getTasks.mockResolvedValue([
      { id: 1, title: 'Active task', completed: false },
      { id: 2, title: 'Completed task', completed: true },
    ]);
    renderTodoPage();

    await screen.findByText('Active task');
    expect(screen.getByText('Completed task')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('Active task')).toBeInTheDocument();
    expect(screen.queryByText('Completed task')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.queryByText('Active task')).not.toBeInTheDocument();
    expect(screen.getByText('Completed task')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Active task')).toBeInTheDocument();
    expect(screen.getByText('Completed task')).toBeInTheDocument();
  });
});
