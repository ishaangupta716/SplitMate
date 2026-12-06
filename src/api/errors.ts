export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'server'
  | 'network'
  | 'session-expired'
  | 'unknown';

export const GENERIC_ERROR_MESSAGE = 'Something went wrong on our side. Try again in a moment.';
export const NETWORK_ERROR_MESSAGE = 'Can’t reach SplitMate. Check your connection and try again.';
export const TIMEOUT_ERROR_MESSAGE = 'The request took too long. Try again.';
export const SESSION_ENDED_MESSAGE = 'Your session ended. Sign in again to continue.';

interface ApiErrorInit {
  message: string;
  kind: ApiErrorKind;
  status?: number | null;
  fieldErrors?: Record<string, string>;
}

/** The one error type the UI deals with, whatever went wrong. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fieldErrors: Record<string, string>;

  constructor({ message, kind, status = null, fieldErrors = {} }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface AxiosLikeError {
  isAxiosError: true;
  code?: string;
  response?: { status: number; data?: unknown };
}

function isAxiosLikeError(error: unknown): error is AxiosLikeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { isAxiosError?: unknown }).isAxiosError === true
  );
}

function kindForStatus(status: number): ApiErrorKind {
  if (status === 400) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'server';
  return 'unknown';
}

function fallbackMessage(kind: ApiErrorKind): string {
  switch (kind) {
    case 'validation':
      return 'Check the highlighted fields and try again.';
    case 'unauthorized':
      return 'You need to sign in to continue.';
    case 'forbidden':
      return 'You don’t have permission to do that.';
    case 'not-found':
      return 'We couldn’t find what you were looking for.';
    case 'conflict':
      return 'That conflicts with existing data.';
    default:
      return GENERIC_ERROR_MESSAGE;
  }
}

function readBody(data: unknown): { message: string | null; fieldErrors: Record<string, string> } {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { message: null, fieldErrors: {} };
  }
  const record = data as Record<string, unknown>;
  const message =
    typeof record.message === 'string' && record.message.trim() !== '' ? record.message.trim() : null;

  const fieldErrors: Record<string, string> = {};
  const rawFieldErrors = record.fieldErrors;
  if (typeof rawFieldErrors === 'object' && rawFieldErrors !== null && !Array.isArray(rawFieldErrors)) {
    for (const [field, text] of Object.entries(rawFieldErrors)) {
      if (typeof text === 'string') fieldErrors[field] = text;
    }
  }
  return { message, fieldErrors };
}

/** Converts anything thrown by the HTTP layer into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosLikeError(error)) {
    const { response } = error;
    if (!response) {
      const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      return new ApiError({
        kind: 'network',
        message: timedOut ? TIMEOUT_ERROR_MESSAGE : NETWORK_ERROR_MESSAGE,
      });
    }
    const kind = kindForStatus(response.status);
    const { message, fieldErrors } = readBody(response.data);
    return new ApiError({
      kind,
      status: response.status,
      fieldErrors,
      // Never surface server-side text for 5xx; it is not written for end users.
      message: kind === 'server' ? GENERIC_ERROR_MESSAGE : (message ?? fallbackMessage(kind)),
    });
  }

  return new ApiError({ kind: 'unknown', message: GENERIC_ERROR_MESSAGE });
}
