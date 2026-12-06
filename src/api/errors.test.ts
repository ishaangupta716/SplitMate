import { describe, expect, it } from 'vitest';
import {
  ApiError,
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  TIMEOUT_ERROR_MESSAGE,
  toApiError,
} from './errors';

function axiosError(status: number | null, data?: unknown, code?: string) {
  return { isAxiosError: true, code, response: status === null ? undefined : { status, data } };
}

describe('toApiError', () => {
  it('keeps the server message for a bad login (401)', () => {
    const error = toApiError(axiosError(401, { status: 401, message: 'Invalid email or password' }));
    expect(error.kind).toBe('unauthorized');
    expect(error.status).toBe(401);
    expect(error.message).toBe('Invalid email or password');
  });

  it('reads field errors from a 400 and ignores non-string values', () => {
    const error = toApiError(
      axiosError(400, { message: 'Validation failed', fieldErrors: { email: 'Enter a valid email', bad: 5 } }),
    );
    expect(error.kind).toBe('validation');
    expect(error.fieldErrors).toEqual({ email: 'Enter a valid email' });
  });

  it('maps 403, 404 and 409', () => {
    expect(toApiError(axiosError(403, { message: 'Nope' })).kind).toBe('forbidden');
    expect(toApiError(axiosError(404, { message: 'Group not found' })).kind).toBe('not-found');
    expect(toApiError(axiosError(409, { message: 'Already a member' })).kind).toBe('conflict');
  });

  it('never shows server text for 5xx', () => {
    const error = toApiError(axiosError(500, { message: 'NullPointerException at ...' }));
    expect(error.kind).toBe('server');
    expect(error.message).toBe(GENERIC_ERROR_MESSAGE);
  });

  it('falls back to a friendly message when the body has none', () => {
    const error = toApiError(axiosError(404, '<html>nope</html>'));
    expect(error.kind).toBe('not-found');
    expect(error.message).toBe('We couldn’t find what you were looking for.');
  });

  it('reports network failures and timeouts', () => {
    expect(toApiError(axiosError(null)).kind).toBe('network');
    expect(toApiError(axiosError(null)).message).toBe(NETWORK_ERROR_MESSAGE);
    expect(toApiError(axiosError(null, undefined, 'ECONNABORTED')).message).toBe(TIMEOUT_ERROR_MESSAGE);
  });

  it('returns an ApiError unchanged and wraps anything else', () => {
    const original = new ApiError({ kind: 'conflict', message: 'x' });
    expect(toApiError(original)).toBe(original);
    const wrapped = toApiError(new Error('boom'));
    expect(wrapped.kind).toBe('unknown');
    expect(wrapped.message).toBe(GENERIC_ERROR_MESSAGE);
  });
});
