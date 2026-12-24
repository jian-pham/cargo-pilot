import type { ReactNode } from 'react';
import { RecordLink } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import type { ListColumn } from './CargoListGrid';

/** The fields of a row that can be shown as they are. */
type Plain<T> = { [K in keyof T]-?: T[K] extends string | number | null | undefined ? K : never }[keyof T] & string;
type Look = { header?: string; width?: number };

/**
 * Makes the columns that most lists share, so that a screen names only its fields. The heading is the text with the name of the
 * field in the messages of the screen, unless `header` gives another. A column of any other kind is written out as a `ListColumn`.
 */
export function cargoColumns<T>(t: (key: string) => string) {
  const show = (row: T, field: Plain<T>) => row[field] as ReactNode;
  return {
    text: (field: Plain<T>, { header = t(field), width }: Look = {}): ListColumn<T> => ({ key: field, header, width, cell: (row) => show(row, field) }),
    /** Names the record and opens it in the panel beside the list. `id` is the field that the address holds. */
    record: (field: Plain<T>, panel: PanelState, id: Plain<T>, { header = t(field), width }: Look = {}): ListColumn<T> =>
      ({ key: field, header, width, cell: (row) => <RecordLink panel={panel} id={row[id] as string | number}>{show(row, field)}</RecordLink> }),
    /** For what is active or not. */
    active: (isActive: (row: T) => boolean): ListColumn<T> => ({
      key: 'status', header: t('status'),
      cell: (row) => <StatusLabel tone={isActive(row) ? 'success' : 'neutral'}>{t(isActive(row) ? 'active' : 'inactive')}</StatusLabel>,
    }),
  };
}
