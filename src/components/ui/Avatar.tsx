import { cn } from '@/lib/cn';
import { getInitial } from '@/lib/format';

/** Initial on a soft mint disc. Decorative: the name is always shown or labelled elsewhere. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800', className)}
    >
      {getInitial(name)}
    </span>
  );
}
