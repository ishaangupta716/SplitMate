import { createContext } from 'react';
import type { LoginRequest, UserResponse } from '@/api/types';
import type { RegisterRequest } from '@/api/auth.api';
import type { ApiError } from '@/api/errors';

export type AuthState =
  /** Checking a stored session with the server. */
  | { status: 'booting' }
  | { status: 'authenticated'; user: UserResponse; expiresAt: number }
  /** notice is "expired" when a session ended without the user asking for it. */
  | { status: 'unauthenticated'; notice: 'expired' | null }
  /** The server could not be reached to confirm a stored session. */
  | { status: 'boot-error'; error: ApiError };

export interface AuthContextValue {
  state: AuthState;
  login(credentials: LoginRequest): Promise<void>;
  register(values: RegisterRequest): Promise<void>;
  logout(): void;
  retryBoot(): void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
