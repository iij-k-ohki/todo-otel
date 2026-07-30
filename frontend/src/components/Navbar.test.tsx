import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import Navbar from './Navbar';

const renderNavbar = () =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>,
  );

describe('Navbar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('shows signup and login links to unauthenticated users', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: 'Signup' })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();
  });

  test('logs out an authenticated user', () => {
    localStorage.setItem('token', 'test-token');
    renderNavbar();

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));

    expect(localStorage.getItem('token')).toBeNull();
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
  });
});
