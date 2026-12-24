import { EyeIcon, HistoryIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import type { RowAction, RowActions } from './rowActions';

type Options<T> = {
  /** What the address calls the record. */
  id: (row: T) => string | number;
  /** The panel has a part with the history. */
  history?: true;
  /** What else this screen offers, below the usual entries. */
  more?: (row: T) => RowAction[];
};

/** What every list with a side panel has: a double click opens the record, and the menu of a right click has view, its history and what the screen adds. */
export function useRecordActions<T>(panel: PanelState, { id, history, more }: Options<T>): RowActions<T> {
  const t = useTranslations('common');
  const open = (row: T) => panel.open(id(row), { view: 'details' });
  return {
    open,
    isOpen: (row) => panel.id === String(id(row)),
    of: (row) => [
      { key: 'view', label: t('view'), icon: EyeIcon, run: () => open(row) },
      ...(history ? [{ key: 'history', label: t('history'), icon: HistoryIcon, run: () => panel.open(id(row), { view: 'history' }) }] : []),
      ...(more?.(row) ?? []),
    ],
  };
}
