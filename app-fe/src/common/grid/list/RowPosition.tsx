'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { PageMeta } from '@/common/api/types';
import type { GridApi } from '../CargoDataGrid';

/**
 * Where the row that the user is on stands in the whole list, not on its page. Nothing for a row that this page of the backend does not
 * have, such as a new one. It listens by itself, so that moving through the rows does not draw the list anew.
 */
export function RowPosition<T>({ grid, rows, meta }: { grid: GridApi<T> | null; rows: string[]; meta: PageMeta }) {
  const t = useTranslations('common');
  const [focused, setFocused] = useState<string | null>(null);
  useEffect(() => {
    if (!grid) return;
    return grid.on('focusChanged', () => setFocused(grid.getFocusedCell()?.rowId ?? null));
  }, [grid]);
  const at = focused === null ? -1 : rows.indexOf(focused);
  if (at < 0) return null;
  return <span data-testid="row-position" className="text-muted-foreground">{t('rowPosition', { row: meta.page * meta.size + at + 1, total: meta.total })}</span>;
}
