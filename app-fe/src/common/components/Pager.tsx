'use client';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { PageMeta } from '@/common/api/types';
import { Button } from '@/common/ui/button';

/** How many records a list has, and the way to its other pages. Pages count from 0, as in the API. `children` stand before the buttons. */
export function Pager({ meta, onPage, hint, children }: { meta: PageMeta; onPage: (page: number) => void; /** Stands quietly beside the number of records. */ hint?: ReactNode; children?: ReactNode }) {
  const t = useTranslations('common');
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground">{t('total', { total: meta.total })}</span>
      <div className="mr-auto">{hint}</div>
      {children}
      <Button variant="outline" data-testid="action-previous" disabled={meta.page === 0} onClick={() => onPage(meta.page - 1)}>
        <ChevronLeftIcon aria-hidden />{t('previous')}
      </Button>
      <Button variant="outline" data-testid="action-next" disabled={(meta.page + 1) * meta.size >= meta.total} onClick={() => onPage(meta.page + 1)}>
        {t('next')}<ChevronRightIcon aria-hidden />
      </Button>
    </div>
  );
}
