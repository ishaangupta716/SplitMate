import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { useAuth } from '@/features/auth/useAuth';
import { readLoginState } from './loginRedirect';

/** Pages for signed-out visitors (sign in). Signed-in users are sent on to the app. */
export function PublicOnlyRoute() {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'booting') return <FullPageSpinner label="Checking your session" />;

  if (state.status === 'authenticated') {
    const { from } = readLoginState(location.state);
    return <Navigate to={from ?? '/app'} replace />;
  }

  // Unauthenticated, or the server was unreachable: the user can still sign in.
  return <Outlet />;
}
