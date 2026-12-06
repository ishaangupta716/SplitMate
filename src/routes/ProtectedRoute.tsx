import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/useAuth';
import type { LoginLocationState } from './loginRedirect';

/** Pages that need a signed-in user. */
export function ProtectedRoute() {
  const { state, logout, retryBoot } = useAuth();
  const location = useLocation();

  if (state.status === 'booting') return <FullPageSpinner label="Checking your session" />;

  if (state.status === 'boot-error') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <ErrorState
          title="Can’t confirm your session"
          message={state.error.message}
          actions={
            <>
              <Button onClick={retryBoot}>Try again</Button>
              <Button variant="secondary" onClick={logout}>
                Sign out
              </Button>
            </>
          }
        />
      </div>
    );
  }

  if (state.status === 'unauthenticated') {
    // Send the user back to this page after sign-in only if the session ended on its own.
    const loginState: LoginLocationState | undefined =
      state.notice === 'expired'
        ? { from: `${location.pathname}${location.search}${location.hash}`, reason: 'expired' }
        : undefined;
    return <Navigate to="/login" replace state={loginState} />;
  }

  return <Outlet />;
}
