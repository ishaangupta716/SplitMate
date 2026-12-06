import type { AuthResponse, UserResponse } from '@/api/types';

/** What is kept in localStorage: the token, when it expires, and the user for quick display. */
export interface StoredSession {
  accessToken: string;
  /** Epoch milliseconds, computed from the backend's expiresIn (seconds) at sign-in. */
  expiresAt: number;
  user: UserResponse;
}

/** Treat a token as expired slightly early so a request never leaves with a token about to lapse. */
const EXPIRY_SKEW_MS = 5_000;

export function buildSession(response: AuthResponse, now: number = Date.now()): StoredSession {
  return {
    accessToken: response.accessToken,
    expiresAt: now + response.expiresIn * 1000,
    user: response.user,
  };
}

export function isSessionExpired(session: Pick<StoredSession, 'expiresAt'>, now: number = Date.now()): boolean {
  return session.expiresAt - EXPIRY_SKEW_MS <= now;
}
