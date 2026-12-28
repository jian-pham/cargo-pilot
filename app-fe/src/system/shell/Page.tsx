import type { ReactNode } from 'react';

/** The head of every system page, and what it holds. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <header className="flex min-h-8 flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{title}</h1>
      </header>
      {children}
    </div>
  );
}
