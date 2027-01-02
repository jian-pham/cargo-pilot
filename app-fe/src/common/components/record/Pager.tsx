'use client';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { PageMeta } from '@/common/api/types';
import type { Paging } from '@/common/navigation/address';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

/** Those that a company can choose from too: `page-size` in settings/platform.yml of the backend. */
const SIZES = [20, 50, 100, 200];
/** Always as many places once there are more pages than that, so the buttons stay where they are from page to page. */
const PLACES = 7;

/** The pages to offer: the first, the last and those around the present one. A string stands for those between. */
function placesOf(page: number, count: number): (number | string)[] {
  const from = (first: number, length: number) => Array.from({ length }, (_, i) => first + i);
  if (count <= PLACES) return from(0, count);
  const near = PLACES - 2;
  if (page < near - 1) return [...from(0, near), 'after', count - 1];
  if (page > count - near) return [0, 'before', ...from(count - near, near)];
  return [0, 'before', ...from(page - 1, near - 2), 'after', count - 1];
}

type Props = {
  meta: PageMeta;
  /** `size` is there only when another number of rows was chosen. */
  onPage: (next: Paging) => void;
  /** Lets the user choose how many rows a page has. */
  sizes?: boolean;
  /** Stands quietly below it all. */
  hint?: ReactNode;
  children?: ReactNode;
};

/** The rows of a page and how many records a list has on the left, the way to its other pages in the middle, `children` on the right. Pages count from 0, as in the API, and from 1 for the user. */
export function Pager({ meta: { page, size, total }, onPage, sizes = false, hint, children }: Props) {
  const t = useTranslations('common');
  const count = Math.ceil(total / size);
  // The company or the address may have another number than those offered.
  const offered = [...new Set([...SIZES, size])].toSorted((a, b) => a - b).map((value) => ({ value, label: t('rowsPerPage', { size: value }) }));
  return (
    <div className="@container grid gap-2">
      {/* The outer columns are equally wide, so the numbers stand in the middle. In a narrow place the parts take lines of their own. */}
      <div className="flex flex-wrap items-center justify-between gap-2 @2xl:grid @2xl:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-2">
          {sizes && (
            // The first row that is shown now is also on the page that comes.
            <Select items={offered} value={size} onValueChange={(next) => { if (next && next !== size) onPage({ page: Math.floor((page * size) / next), size: next }); }}>
              <SelectTrigger data-testid="page-size" aria-label={t('rowsOnPage')}><SelectValue /></SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {offered.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <span className="text-muted-foreground">{t('total', { total })}</span>
        </div>
        {/* Without a record there is no page to go to. The place stays, so what stands at the right does not move. */}
        <nav aria-label={t('pages')} className={cn('flex items-center gap-1 @max-sm:gap-0.5', count === 0 && 'invisible')}>
          <Button variant="outline" size="icon" data-testid="action-previous" aria-label={t('previous')} disabled={page === 0} onClick={() => onPage({ page: page - 1 })}>
            <ChevronLeftIcon aria-hidden />
          </Button>
          {placesOf(page, count).map((place) => (typeof place === 'string' ? <span key={place} aria-hidden className="
            min-w-8 text-center text-muted-foreground
            @max-sm:min-w-7
          ">…</span> : (
            <Button key={place} variant={place === page ? 'default' : 'ghost'} className="min-w-8 px-2 @max-sm:min-w-7 @max-sm:px-1" data-testid={`page-${place + 1}`} aria-label={t('pageNumber', { page: place + 1 })}
              aria-current={place === page ? 'page' : undefined} onClick={() => { if (place !== page) onPage({ page: place }); }}>
              {place + 1}
            </Button>
          )))}
          <Button variant="outline" size="icon" data-testid="action-next" aria-label={t('next')} disabled={page + 1 >= count} onClick={() => onPage({ page: page + 1 })}>
            <ChevronRightIcon aria-hidden />
          </Button>
        </nav>
        <div className="flex items-center justify-end gap-2">{children}</div>
      </div>
      {hint}
    </div>
  );
}
