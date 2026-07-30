import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, test } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

const wrapper = ({ children }: PropsWithChildren) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('restores the token from local storage', () => {
    localStorage.setItem('token', 'stored-token');

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.token).toBe('stored-token');
    expect(result.current.isAuthenticated).toBe(true);
  });

  test('stores a token when logging in', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.login('new-token'));

    expect(result.current.token).toBe('new-token');
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('token')).toBe('new-token');
  });

  test('clears the token when logging out', () => {
    localStorage.setItem('token', 'stored-token');
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.logout());

    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });

  test('rejects use outside AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider',
    );
  });
});
