import { describe, expect, it } from 'vitest';
import { normalizeEmail, pickLoginFieldErrors, validateLogin } from './validation';

describe('validateLogin', () => {
  it('passes valid input', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('requires both fields', () => {
    expect(validateLogin({ email: '  ', password: '' })).toEqual({
      email: 'Enter your email address',
      password: 'Enter your password',
    });
  });

  it('rejects a malformed email', () => {
    expect(validateLogin({ email: 'nope', password: 'x' }).email).toBe('Enter a valid email address');
    expect(validateLogin({ email: 'a@b', password: 'x' }).email).toBe('Enter a valid email address');
  });

  it('does not impose the 8 character rule on login', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'short' })).toEqual({});
  });
});

describe('helpers', () => {
  it('normalises email', () => {
    expect(normalizeEmail('  Rahul@Example.COM ')).toBe('rahul@example.com');
  });

  it('keeps only login field errors', () => {
    expect(pickLoginFieldErrors({ email: 'bad', other: 'x' })).toEqual({ email: 'bad' });
  });
});
