import { Spinner } from '@/components/ui/Spinner';

export function FullPageSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <span className="sr-only">{label}</span>
      <Spinner className="h-6 w-6 text-brand-600" />
    </div>
  );
}
