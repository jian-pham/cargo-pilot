import type { ReactNode } from 'react';

/** The head of every system page: what it is, its state, and what can be done. */
export function Page({ title, status, actions, children }: { title: string; status?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <header className="flex min-h-8 flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        {status}
        {actions && <div className="ml-auto flex flex-wrap gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
