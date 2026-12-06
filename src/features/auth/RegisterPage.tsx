import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { usePageTitle } from '@/hooks/usePageTitle';
import { AuthLayout } from './components/AuthLayout';
import { useAuth } from './useAuth';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null);
    if (!name.trim() || name.trim().length > 100) { setError('Enter your name (up to 100 characters).'); return; }
    if (!emailPattern.test(email.trim()) || email.trim().length > 255) { setError('Enter a valid email address.'); return; }
    if (password.length < 8 || password.length > 72) { setError('Password must contain 8 to 72 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setSubmitting(true);
    try { await register({ name: name.trim(), email: email.trim().toLowerCase(), password }); }
    catch (cause) { setError(toApiError(cause).message); setSubmitting(false); }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Create your account</h1>
      <p className="mt-2 text-ink-2">Start keeping shared expenses organised.</p>
      {error ? <div className="mt-5"><Alert tone="error">{error}</Alert></div> : null}
      <form onSubmit={submit} noValidate className="mt-7 space-y-4">
        <TextField label="Full name" autoComplete="name" maxLength={100} autoFocus value={name} onChange={(event) => setName(event.target.value)} />
        <TextField label="Email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <PasswordField label="Password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <PasswordField label="Confirm password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        <p className="text-xs text-muted">Use 8–72 characters. Your password is stored securely by the backend.</p>
        <Button type="submit" fullWidth size="lg" loading={submitting}>{submitting ? 'Creating account…' : 'Create account'}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
}
