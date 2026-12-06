import { describe, expect, it } from 'vitest';
import { isAuthRequestUrl, isSessionProbeUrl, isSessionStillValid } from './sessionGuard';

const axiosError = (status: number | null) => ({
  isAxiosError: true,
  response: status === null ? undefined : { status, data: {} },
});

describe('isSessionStillValid', () => {
  it('is true when the probe succeeds', async () => {
    expect(await isSessionStillValid(() => Promise.resolve({}))).toBe(true);
  });

  it('is false only when the probe itself returns 401', async () => {
    expect(await isSessionStillValid(() => Promise.reject(axiosError(401)))).toBe(false);
  });

  it('keeps the session on network failure or server error', async () => {
    expect(await isSessionStillValid(() => Promise.reject(axiosError(null)))).toBe(true);
    expect(await isSessionStillValid(() => Promise.reject(axiosError(500)))).toBe(true);
  });
});

describe('url helpers', () => {
  it('recognises public auth endpoints', () => {
    expect(isAuthRequestUrl('/auth/login')).toBe(true);
    expect(isAuthRequestUrl('/auth/register')).toBe(true);
    expect(isAuthRequestUrl('/users/me')).toBe(false);
    expect(isAuthRequestUrl(undefined)).toBe(false);
  });

  it('recognises the session probe', () => {
    expect(isSessionProbeUrl('/users/me')).toBe(true);
    expect(isSessionProbeUrl('/groups')).toBe(false);
  });
});
