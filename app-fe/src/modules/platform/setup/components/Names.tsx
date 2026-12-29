'use client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { Button } from '@/common/ui/button';

/** Fields or columns, one below the other. */
export function Names({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <div className="grid gap-1"><h2 className="text-base font-semibold">{title}</h2><p className="text-muted-foreground">{text}</p><ul>{children}</ul></div>;
}

/** One of them, to choose. `mark` says when it is required or hidden. */
export function Name({ name, label, mark, onChoose }: { name: string; label: string; mark: unknown; onChoose: (name: string) => void }) {
  const t = useTranslations('common');
  return (
    <li>
      <Button variant="ghost" className="w-full justify-between" data-testid={`setup-choose-${name}`} onClick={() => onChoose(name)}>
        <span className="truncate">{label}</span>
        {(mark === 'required' || mark === 'hidden') && <StatusLabel tone={mark === 'required' ? 'info' : 'warning'}>{t(mark)}</StatusLabel>}
      </Button>
    </li>
  );
}
