import { usePageTitle } from '@/hooks/usePageTitle';
import { formatDate, formatTime } from '@/lib/format';
import { useAuthenticatedUser } from '@/features/auth/useAuth';

/**
 * Read-only: the backend has no endpoint to edit a profile or change a
 * password. Name, email and member-since come from GET /api/users/me, which
 * the app calls when it starts.
 */
export function AccountPage() {
  usePageTitle('Account');
  const { user, expiresAt } = useAuthenticatedUser();

  const rows = [
    { label: 'Name', value: user.name },
    { label: 'Email', value: user.email },
    { label: 'Member since', value: formatDate(user.createdAt) },
    { label: 'Session ends', value: `${formatDate(expiresAt)}, ${formatTime(expiresAt)}` },
  ];

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Account</h1>
      <p className="mt-1 text-ink-2">Your details and current session.</p>

      <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-white shadow-xs">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="break-all text-sm font-medium text-ink sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
