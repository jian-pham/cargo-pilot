'use client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useOpts } from '@/common/logic/opts';
import { useOurName } from '@/common/settings/ScreenNames';

/** The facts of a record that are read, not edited. A fact without a value shows a dash. `name` is that of the field, for one that a company can rename, or an option hide. */
export function DetailList({ items }: { items: { name?: string; label: string; value: ReactNode }[] }) {
  const ourName = useOurName();
  const t = useTranslations();
  const opts = useOpts();
  const shown = items.filter(({ name }) => name === undefined || opts.shows(name));
  const labelOf = (name = '') => { const label = opts.label(name); return label && t(label); };
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
      {shown.map(({ name, label, value }) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-muted-foreground" title={ourName(name)}>{labelOf(name) ?? label}</dt>
          <dd className="min-w-0 wrap-break-word">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
