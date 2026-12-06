import type { StoredSession } from './session';

export const AUTH_STORAGE_KEY = 'splitmate.auth.v1';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function isStoredSession(value: unknown): value is StoredSession {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const user = record.user as Record<string, unknown> | null | undefined;
  return (
    typeof record.accessToken === 'string' &&
    record.accessToken !== '' &&
    typeof record.expiresAt === 'number' &&
    Number.isFinite(record.expiresAt) &&
    typeof user === 'object' &&
    user !== null &&
    typeof user.id === 'number' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string'
  );
}

/**
 * Storage access is injected so it can be tested, and every call is guarded:
 * localStorage can be unavailable (private mode, blocked cookies) or full.
 * When it fails the app still works for the current tab, it just will not
 * remember the session across reloads.
 */
export function createAuthStorage(storage: StorageLike | null) {
  function clear(): void {
    try {
      storage?.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Nothing useful to do.
    }
  }

  function read(): StoredSession | null {
    if (!storage) return null;
    try {
      const raw = storage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (isStoredSession(parsed)) return parsed;
    } catch {
      // Fall through: unreadable data is treated as no session.
    }
    clear();
    return null;
  }

  function write(session: StoredSession): void {
    try {
      storage?.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore: see note above.
    }
  }

  return { read, write, clear };
}

function browserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const authStorage = createAuthStorage(browserStorage());
