import type { ReactNode } from 'react';
import { Logo } from '@/components/ui/Logo';

const ledger = [
  { term: 'Split', detail: 'equal, exact or percentage' },
  { term: 'Track', detail: 'who owes whom' },
  { term: 'Settle', detail: 'record each payment' },
];

/** Two columns on large screens: a quiet ledger panel and the form. One column below that. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col border-r border-brand-100 bg-brand-50 px-12 py-10 lg:flex">
        <Logo />
        <div className="my-auto max-w-md">
          <p className="text-balance text-4xl font-semibold tracking-tight text-ink">Split expenses. Stay friends.</p>
          <p className="mt-4 text-ink-2">Keep shared costs in one place and always know where everyone stands.</p>
          <dl className="mt-10 space-y-4">
            {ledger.map(({ term, detail }) => (
              <div key={term} className="flex items-baseline gap-3">
                <dt className="font-medium text-ink">{term}</dt>
                <span aria-hidden="true" className="flex-1 -translate-y-1 border-b-2 border-dotted border-brand-300" />
                <dd className="text-sm text-ink-2">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>

      <main id="main" className="px-6 pb-10 pt-10 sm:px-10 sm:pt-[16vh]">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mb-12 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
