import type { ReactNode } from 'react';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { ListColumn } from './CargoListGrid';
import type { ColumnEdit } from './columnEdit';

/** The fields of a row that can be shown as they are. */
type Plain<T> = { [K in keyof T]-?: T[K] extends string | number | null | undefined ? K : never }[keyof T] & string;
type Look<T> = { header?: string; width?: number; /** Edited in its row, as text unless it says otherwise. */ edit?: Omit<ColumnEdit<T>, 'value' | 'put'> };

/**
 * Makes the columns that most lists share, so that a screen names only its fields. The heading is the text with the name of the
 * field in the messages of the screen, unless `header` gives another. A column of any other kind is written out as a `ListColumn`.
 */
export function cargoColumns<T>(t: (key: string) => string) {
  const show = (row: T, field: Plain<T>) => row[field] as ReactNode;
  const editOf = (field: Plain<T>, edit: Look<T>['edit']): ColumnEdit<T> | undefined => edit && { ...edit, value: (row) => String(row[field] ?? ''), put: (row, value) => ({ ...row, [field]: value }) };
  return {
    text: (field: Plain<T>, { header = t(field), width, edit }: Look<T> = {}): ListColumn<T> => ({ key: field, header, width, edit: editOf(field, edit), cell: (row) => show(row, field) }),
    /** What names the record, such as its code. */
    record: (field: Plain<T>, { header = t(field), width, edit }: Look<T> = {}): ListColumn<T> =>
      ({ key: field, header, width, edit: editOf(field, edit), cell: (row) => <span className="font-medium">{show(row, field)}</span> }),
    /** For what is active or not. */
    active: (isActive: (row: T) => boolean): ListColumn<T> => ({
      key: 'status', header: t('status'),
      cell: (row) => <StatusLabel tone={isActive(row) ? 'success' : 'neutral'}>{t(isActive(row) ? 'active' : 'inactive')}</StatusLabel>,
    }),
  };
}
