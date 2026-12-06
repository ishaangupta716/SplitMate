import { describe, expect, it } from 'vitest';
import type { AuthResponse, UserResponse } from '@/api/types';
import { AUTH_STORAGE_KEY, createAuthStorage, type StorageLike } from './authStorage';
import { buildSession, isSessionExpired } from './session';

const user: UserResponse = { id: 7, name: 'Rahul', email: 'rahul@example.com', role: 'USER', createdAt: '2026-12-01T10:00:00Z' };
const response: AuthResponse = { tokenType: 'Bearer', accessToken: 'abc.def.ghi', expiresIn: 86400, user };

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

describe('buildSession / isSessionExpired', () => {
  it('converts expiresIn seconds to an absolute time', () => {
    const session = buildSession(response, 1_000_000);
    expect(session.expiresAt).toBe(1_000_000 + 86_400_000);
    expect(session.accessToken).toBe('abc.def.ghi');
  });

  it('treats a token as expired slightly early', () => {
    const session = { expiresAt: 100_000 };
    expect(isSessionExpired(session, 50_000)).toBe(false);
    expect(isSessionExpired(session, 95_000)).toBe(true);
    expect(isSessionExpired(session, 200_000)).toBe(true);
  });
});

describe('authStorage', () => {
  it('round-trips a session and clears it', () => {
    const storage = memoryStorage();
    const auth = createAuthStorage(storage);
    const session = buildSession(response, 1);
    auth.write(session);
    expect(auth.read()).toEqual(session);
    auth.clear();
    expect(auth.read()).toBeNull();
  });

  it('treats corrupt or incomplete data as no session and removes it', () => {
    const corrupt = memoryStorage({ [AUTH_STORAGE_KEY]: '{not json' });
    expect(createAuthStorage(corrupt).read()).toBeNull();
    expect(AUTH_STORAGE_KEY in corrupt.data).toBe(false);

    const incomplete = memoryStorage({ [AUTH_STORAGE_KEY]: JSON.stringify({ accessToken: 'x' }) });
    expect(createAuthStorage(incomplete).read()).toBeNull();
    expect(AUTH_STORAGE_KEY in incomplete.data).toBe(false);
  });

  it('works without storage and survives a storage that throws', () => {
    const none = createAuthStorage(null);
    none.write(buildSession(response, 1));
    expect(none.read()).toBeNull();

    const throwing = createAuthStorage({
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    throwing.write(buildSession(response, 1));
    expect(throwing.read()).toBeNull();
    throwing.clear();
  });
});
