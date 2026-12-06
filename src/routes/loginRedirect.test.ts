import { describe, expect, it } from 'vitest';
import { isSafeRedirectPath, readLoginState } from './loginRedirect';

describe('isSafeRedirectPath', () => {
  it('allows in-app paths', () => {
    expect(isSafeRedirectPath('/app/groups/3?tab=x#y')).toBe(true);
  });

  it('blocks external, protocol-relative and login targets', () => {
    expect(isSafeRedirectPath('https://evil.example')).toBe(false);
    expect(isSafeRedirectPath('//evil.example')).toBe(false);
    expect(isSafeRedirectPath('/\\evil.example')).toBe(false);
    expect(isSafeRedirectPath('/login')).toBe(false);
    expect(isSafeRedirectPath('/login?x=1')).toBe(false);
    expect(isSafeRedirectPath('relative/path')).toBe(false);
  });
});

describe('readLoginState', () => {
  it('reads a valid state', () => {
    expect(readLoginState({ from: '/app/account', reason: 'expired' })).toEqual({ from: '/app/account', reason: 'expired' });
  });

  it('ignores junk', () => {
    expect(readLoginState(null)).toEqual({});
    expect(readLoginState('x')).toEqual({});
    expect(readLoginState({ from: '//evil', reason: 'other' })).toEqual({});
  });
});
