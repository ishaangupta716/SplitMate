import { cn } from '@/lib/cn';

/** A circle split in two: the product idea in one shape. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path className="fill-brand-300" d="M11 3a9 9 0 0 0 0 18z" />
      <path className="fill-brand-600" d="M13 3a9 9 0 0 1 0 18z" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-brand-700', className)}>
      <LogoMark className="h-7 w-7" />
      SplitMate
    </span>
  );
}
