import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { usePageTitle } from '@/hooks/usePageTitle';
import { readLoginState } from '@/routes/loginRedirect';
import { AuthLayout } from './components/AuthLayout';
import { useAuth } from './useAuth';
import {
  normalizeEmail,
  pickLoginFieldErrors,
  validateLogin,
  type LoginFieldErrors,
} from './validation';

export function LoginPage() {
  usePageTitle('Sign in');

  const { login } = useAuth();
  const location = useLocation();
  const { reason } = readLoginState(location.state);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validateLogin({ email, password });
    setErrors(validation);
    setFormError(null);
    if (validation.email) return emailRef.current?.focus();
    if (validation.password) return passwordRef.current?.focus();

    setSubmitting(true);
    try {
      // On success the auth state changes and PublicOnlyRoute redirects; nothing else to do here.
      await login({ email: normalizeEmail(email), password });
    } catch (error) {
      const apiError = toApiError(error);
      const serverFieldErrors = pickLoginFieldErrors(apiError.fieldErrors);
      if (apiError.kind === 'validation' && Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
      } else {
        setFormError(apiError.message);
      }
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Sign in</h1>
      <p className="mt-2 text-ink-2">Sign in to manage your shared expenses.</p>

      {reason === 'expired' || formError ? (
        <div className="mt-6 space-y-3">
          {reason === 'expired' ? (
            <Alert tone="warning" title="Your session ended">
              Sign in again to continue where you left off.
            </Alert>
          ) : null}
          {formError ? <Alert tone="error">{formError}</Alert> : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <TextField
          ref={emailRef}
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <PasswordField
          ref={passwordRef}
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">New to SplitMate? <Link to="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link></p>
    </AuthLayout>
  );
}
