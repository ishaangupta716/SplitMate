import { Spinner } from './Spinner';

export function LoadingPanel({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted"><Spinner className="h-5 w-5" /><span>{label}</span></div>;
}
