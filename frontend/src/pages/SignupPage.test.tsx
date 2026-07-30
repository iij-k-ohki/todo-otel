import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import api from '../services/api';
import SignupPage from './SignupPage';

vi.mock('../services/api', () => ({
  default: {
    signup: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

const renderSignupPage = () =>
  render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<div>Login destination</div>} />
      </Routes>
    </MemoryRouter>,
  );

const submitCredentials = () => {
  fireEvent.change(screen.getByLabelText('Username:'), {
    target: { value: 'alice' },
  });
  fireEvent.change(screen.getByLabelText('Password:'), {
    target: { value: 'password123' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Signup' }));
};

describe('SignupPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('navigates to login after successful signup', async () => {
    mockedApi.signup.mockResolvedValue();
    renderSignupPage();

    submitCredentials();

    expect(await screen.findByText('Login destination')).toBeInTheDocument();
    expect(mockedApi.signup).toHaveBeenCalledWith('alice', 'password123');
    expect(window.alert).toHaveBeenCalledWith(
      'Signup successful! Please login.',
    );
  });

  test('stays on signup when registration fails', async () => {
    mockedApi.signup.mockRejectedValue(new Error('username already exists'));
    renderSignupPage();

    submitCredentials();

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith(
        'Signup failed: username already exists',
      ),
    );
    expect(screen.getByRole('heading', { name: 'Signup Page' })).toBeInTheDocument();
  });
});
