import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

type Tone = 'error' | 'warning' | 'info' | 'success';

const tones: Record<Tone, { box: string; icon: LucideIcon }> = {
  error: { box: 'border-negative/25 bg-negative-soft text-negative', icon: CircleAlert },
  warning: { box: 'border-warning/25 bg-warning-soft text-warning', icon: TriangleAlert },
  info: { box: 'border-info/25 bg-info-soft text-info', icon: Info },
  success: { box: 'border-positive/25 bg-positive-soft text-positive', icon: CircleCheck },
};

interface AlertProps {
  tone: Tone;
  title?: string;
  children: ReactNode;
  className?: string;
}

/** Errors are announced immediately (role="alert"); other tones politely (role="status"). */
export function Alert({ tone, title, children, className }: AlertProps) {
  const { box, icon: Icon } = tones[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-lg border p-3.5 text-sm', box, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>
        {title ? <p className="font-medium">{title}</p> : null}
        <div className={title ? 'mt-0.5' : undefined}>{children}</div>
      </div>
    </div>
  );
}
