'use client';
import type { ReactNode } from 'react';
import { useOurName } from '@/common/settings/ScreenNames';

/** The facts of a record that are read, not edited. A fact without a value shows a dash. `name` is that of the field, for one that a company can rename. */
export function DetailList({ items }: { items: { name?: string; label: string; value: ReactNode }[] }) {
  const ourName = useOurName();
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
      {items.map(({ name, label, value }) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-muted-foreground" title={ourName(name)}>{label}</dt>
          <dd className="min-w-0 wrap-break-word">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
