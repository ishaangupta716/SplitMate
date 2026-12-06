import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { usePageTitle } from '@/hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div className="grid min-h-dvh place-items-center">
      <ErrorState
        title="Page not found"
        message="The page you’re looking for doesn’t exist or has moved."
        actions={
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700 motion-reduce:transition-none"
          >
            Go to SplitMate
          </Link>
        }
      />
    </div>
  );
}
