import { toApiError } from './errors';

/** The cheapest authenticated endpoint; used to ask "is this token still good?". */
export const SESSION_PROBE_PATH = '/users/me';

/** Login and register are public: they never carry a token and a 401 there means bad credentials. */
export function isAuthRequestUrl(url: string | undefined): boolean {
  return typeof url === 'string' && url.startsWith('/auth/');
}

export function isSessionProbeUrl(url: string | undefined): boolean {
  return url === SESSION_PROBE_PATH;
}

/**
 * The backend can report some server errors as 401 (a malformed request body
 * with a valid token returned 401 in testing), so a bare 401 must not log the
 * user out. This runs the probe and treats ONLY a 401 from the probe as a dead
 * session. Network failures and 5xx leave the session alone.
 */
export async function isSessionStillValid(probe: () => Promise<unknown>): Promise<boolean> {
  try {
    await probe();
    return true;
  } catch (error) {
    return toApiError(error).status !== 401;
  }
}
