import { useContext } from 'react';
import type { UserResponse } from '@/api/types';
import { AuthContext, type AuthContextValue } from './authContext';

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}

/** For screens behind ProtectedRoute, where a user is guaranteed to exist. */
export function useAuthenticatedUser(): { user: UserResponse; expiresAt: number } {
  const { state } = useAuth();
  if (state.status !== 'authenticated') {
    throw new Error('useAuthenticatedUser must be used on a protected route.');
  }
  return { user: state.user, expiresAt: state.expiresAt };
}
