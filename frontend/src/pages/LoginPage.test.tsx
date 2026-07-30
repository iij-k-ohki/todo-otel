import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import api from '../services/api';
import LoginPage from './LoginPage';

vi.mock('../services/api', () => ({
  default: {
    login: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

const renderLoginPage = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Todo destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

const submitCredentials = () => {
  fireEvent.change(screen.getByLabelText('Username:'), {
    target: { value: 'alice' },
  });
  fireEvent.change(screen.getByLabelText('Password:'), {
    target: { value: 'password123' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));
};

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('stores the token and navigates after successful login', async () => {
    mockedApi.login.mockResolvedValue({ token: 'issued-token' });
    renderLoginPage();

    submitCredentials();

    expect(await screen.findByText('Todo destination')).toBeInTheDocument();
    expect(mockedApi.login).toHaveBeenCalledWith('alice', 'password123');
    expect(localStorage.getItem('token')).toBe('issued-token');
  });

  test('stays logged out when login fails', async () => {
    mockedApi.login.mockRejectedValue(new Error('Invalid credentials'));
    renderLoginPage();

    submitCredentials();

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        'Login failed: Invalid credentials',
      ),
    );
    expect(screen.getByRole('heading', { name: 'Login Page' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
