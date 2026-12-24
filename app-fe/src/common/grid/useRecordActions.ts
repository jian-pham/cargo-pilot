import { EyeIcon, HistoryIcon, PencilIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import type { RowAction, RowActions } from './RowMenu';

type Options<T> = {
  /** What the address calls the record. */
  id: (row: T) => string | number;
  name: (row: T) => string;
  /** Whether this user may change this record. Without it nobody can. */
  canEdit?: (row: T) => boolean;
  /** Opens the row itself, where the table shows every field. Without it the form in the panel opens. */
  editRow?: (row: T, column?: string) => void;
  /** The panel has a part with the history. */
  history?: true;
  /** What else this screen offers, below the usual entries. */
  more?: (row: T) => RowAction[];
};

/** The entries that every list with a side panel has: view and edit, then its history and what the screen adds. */
export function useRecordActions<T>(panel: PanelState, { id, name, canEdit, editRow, history, more }: Options<T>): RowActions<T> {
  const t = useTranslations('common');
  return {
    name,
    isOpen: (row) => panel.id === String(id(row)),
    of: (row) => [
      { key: 'view', label: t('view'), icon: EyeIcon, href: panel.href(id(row)), run: () => panel.open(id(row), { view: 'details' }) },
      ...(canEdit?.(row) ? [{ key: 'edit', label: t('edit'), icon: PencilIcon, ...(editRow && { takesFocus: true as const }), run: (column?: string) => {
        if (!editRow) { panel.open(id(row), { edit: true }); return; }
        // It lies over the list, so over the row too.
        if (panel.id) panel.close();
        editRow(row, column);
      } }] : []),
      ...(history ? [{ key: 'history', label: t('history'), icon: HistoryIcon, run: () => panel.open(id(row), { view: 'history' }) }] : []),
      ...(more?.(row) ?? []),
    ],
  };
}
