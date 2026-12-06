/** State passed to /login when a protected page sends the user there. */
export interface LoginLocationState {
  /** Where to return after signing in. */
  from?: string;
  reason?: 'expired';
}

/** Only in-app paths, never another site and never the login page itself. */
export function isSafeRedirectPath(path: string): boolean {
  return (
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.startsWith('/\\') &&
    !/^\/login(\/|\?|#|$)/.test(path)
  );
}

export function readLoginState(state: unknown): LoginLocationState {
  if (typeof state !== 'object' || state === null) return {};
  const { from, reason } = state as Record<string, unknown>;
  const result: LoginLocationState = {};
  if (typeof from === 'string' && isSafeRedirectPath(from)) result.from = from;
  if (reason === 'expired') result.reason = 'expired';
  return result;
}
