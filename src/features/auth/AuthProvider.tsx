import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { login as loginRequest, register as registerRequest, getCurrentUser, type RegisterRequest } from '@/api/auth.api';
import { registerSessionBridge } from '@/api/client';
import { toApiError } from '@/api/errors';
import type { AuthResponse, LoginRequest } from '@/api/types';
import { AuthContext, type AuthContextValue, type AuthState } from './authContext';
import { authStorage } from './authStorage';
import { buildSession, isSessionExpired, type StoredSession } from './session';

/** Largest delay setTimeout accepts. */
const MAX_TIMEOUT_MS = 2_147_483_647;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'booting' });
  const [bootAttempt, setBootAttempt] = useState(0);
  // The HTTP client reads the token synchronously, so it lives in a ref as well as in storage.
  const sessionRef = useRef<StoredSession | null>(null);

  const endSession = useCallback(() => {
    authStorage.clear();
    sessionRef.current = null;
    // If the user already signed out, a late failing request must not turn that into "expired".
    setState((previous) =>
      previous.status === 'unauthenticated' ? previous : { status: 'unauthenticated', notice: 'expired' },
    );
  }, []);

  useEffect(
    () =>
      registerSessionBridge({
        getToken: () => sessionRef.current?.accessToken ?? null,
        isExpired: () => {
          const session = sessionRef.current;
          return session !== null && isSessionExpired(session);
        },
        onSessionEnded: endSession,
      }),
    [endSession],
  );

  // On load (and on retry): confirm a stored session with the server.
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const stored = authStorage.read();
      if (!stored) {
        setState({ status: 'unauthenticated', notice: null });
        return;
      }
      if (isSessionExpired(stored)) {
        authStorage.clear();
        setState({ status: 'unauthenticated', notice: 'expired' });
        return;
      }

      sessionRef.current = stored;
      setState((previous) => (previous.status === 'booting' ? previous : { status: 'booting' }));

      try {
        const user = await getCurrentUser();
        if (cancelled) return;
        const confirmed: StoredSession = { ...stored, user };
        authStorage.write(confirmed);
        sessionRef.current = confirmed;
        setState({ status: 'authenticated', user, expiresAt: confirmed.expiresAt });
      } catch (error) {
        if (cancelled) return;
        const apiError = toApiError(error);
        // A rejected token already ended the session through the bridge.
        if (apiError.kind === 'session-expired') return;
        setState({ status: 'boot-error', error: apiError });
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [bootAttempt]);

  // End the session in the UI the moment the token runs out, not on the next request.
  const expiresAt = state.status === 'authenticated' ? state.expiresAt : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const delay = Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMEOUT_MS);
    const timer = window.setTimeout(endSession, delay);
    return () => window.clearTimeout(timer);
  }, [expiresAt, endSession]);

  const acceptAuthResponse = useCallback((response: AuthResponse) => {
    const session = buildSession(response);
    authStorage.write(session);
    sessionRef.current = session;
    setState({ status: 'authenticated', user: session.user, expiresAt: session.expiresAt });
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    acceptAuthResponse(await loginRequest(credentials));
  }, [acceptAuthResponse]);

  const register = useCallback(async (values: RegisterRequest) => {
    acceptAuthResponse(await registerRequest(values));
  }, [acceptAuthResponse]);

  const logout = useCallback(() => {
    authStorage.clear();
    sessionRef.current = null;
    setState({ status: 'unauthenticated', notice: null });
  }, []);

  const retryBoot = useCallback(() => setBootAttempt((attempt) => attempt + 1), []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, login, register, logout, retryBoot }),
    [state, login, register, logout, retryBoot],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
