import { EyeIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import type { RowAction, RowActions } from './rowActions';

type Options<T> = {
  /** What the address calls the record. */
  id: (row: T) => string | number;
  /** Only what can be done nowhere else. What the record shows, such as its history, is reached in the record. */
  more?: (row: T) => RowAction[];
};

/** What every list with a side panel has: the menu of a right click has "Detail", which opens the record, and seldom something more. */
export function useRecordActions<T>(panel: PanelState, { id, more }: Options<T>): RowActions<T> {
  const t = useTranslations('common');
  return {
    isOpen: (row) => panel.id === String(id(row)),
    of: (row) => [
      { key: 'detail', label: t('detail'), icon: EyeIcon, run: () => panel.open(id(row), { view: 'details' }) },
      ...(more?.(row) ?? []),
    ],
  };
}
