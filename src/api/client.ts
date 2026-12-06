import axios, { type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/config/env';
import { ApiError, GENERIC_ERROR_MESSAGE, SESSION_ENDED_MESSAGE, toApiError } from './errors';
import {
  SESSION_PROBE_PATH,
  isAuthRequestUrl,
  isSessionProbeUrl,
  isSessionStillValid,
} from './sessionGuard';

/**
 * The HTTP layer does not know how sessions are stored. The auth provider
 * registers this bridge so the client can read the token and report that the
 * session has ended.
 */
export type SessionEndReason = 'expired' | 'invalid';

export interface SessionBridge {
  getToken(): string | null;
  isExpired(): boolean;
  onSessionEnded(reason: SessionEndReason): void;
}

let bridge: SessionBridge | null = null;

export function registerSessionBridge(next: SessionBridge): () => void {
  bridge = next;
  return () => {
    if (bridge === next) bridge = null;
  };
}

const REQUEST_TIMEOUT_MS = 15_000;

/** The single Axios instance every feature uses. */
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

// Interceptor-free client used only to ask the server whether a token is still valid.
const probeClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

function sessionEndedError(): ApiError {
  return new ApiError({ kind: 'session-expired', status: 401, message: SESSION_ENDED_MESSAGE });
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const current = bridge;
  if (!current || isAuthRequestUrl(config.url)) return config;

  if (current.isExpired()) {
    current.onSessionEnded('expired');
    return Promise.reject(sessionEndedError());
  }

  const token = current.getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

let pendingCheck: Promise<boolean> | null = null;

/** Concurrent 401s share one probe request. */
function confirmSession(current: SessionBridge): Promise<boolean> {
  if (!pendingCheck) {
    const token = current.getToken() ?? '';
    pendingCheck = isSessionStillValid(() =>
      probeClient.get(SESSION_PROBE_PATH, { headers: { Authorization: `Bearer ${token}` } }),
    ).finally(() => {
      pendingCheck = null;
    });
  }
  return pendingCheck;
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const apiError = toApiError(error);
    const current = bridge;
    const url = axios.isAxiosError(error) ? error.config?.url : undefined;

    // Only a 401 on a protected endpoint needs special handling.
    if (apiError.status !== 401 || !current || isAuthRequestUrl(url)) {
      return Promise.reject(apiError);
    }

    // The probe endpoint itself returned 401, or there is no token left: the session is over.
    if (isSessionProbeUrl(url) || !current.getToken()) {
      current.onSessionEnded('invalid');
      return Promise.reject(sessionEndedError());
    }

    if (!(await confirmSession(current))) {
      current.onSessionEnded('invalid');
      return Promise.reject(sessionEndedError());
    }

    // The token is fine, so this 401 was a masked server error.
    return Promise.reject(new ApiError({ kind: 'server', status: 401, message: GENERIC_ERROR_MESSAGE }));
  },
);
