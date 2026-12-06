import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

interface ErrorStateProps {
  title: string;
  message: string;
  /** Buttons or links that tell the user what to do next. */
  actions?: ReactNode;
}

/** Replaces content that could not be loaded. Says what happened and what to do. */
export function ErrorState({ title, message, actions }: ErrorStateProps) {
  return (
    <div role="alert" className="mx-auto flex max-w-sm flex-col items-center px-6 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-negative-soft text-negative">
        <CircleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-ink-2">{message}</p>
      {actions ? <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </div>
  );
}
