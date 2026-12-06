export interface LoginValues {
  email: string;
  password: string;
}

export type LoginFieldErrors = Partial<Record<keyof LoginValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the backend rules for login: both fields required, email must be valid. */
export function validateLogin({ email, password }: LoginValues): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const trimmedEmail = email.trim();

  if (trimmedEmail === '') errors.email = 'Enter your email address';
  else if (!EMAIL_PATTERN.test(trimmedEmail)) errors.email = 'Enter a valid email address';

  if (password === '') errors.password = 'Enter your password';

  return errors;
}

/** The backend stores emails in lower case. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Keeps only the server field errors that belong to the login form. */
export function pickLoginFieldErrors(fieldErrors: Record<string, string>): LoginFieldErrors {
  const picked: LoginFieldErrors = {};
  if (fieldErrors.email) picked.email = fieldErrors.email;
  if (fieldErrors.password) picked.password = fieldErrors.password;
  return picked;
}
