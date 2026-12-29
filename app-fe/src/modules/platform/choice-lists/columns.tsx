import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { CellSwitch } from '@/common/grid/CellSwitch';
import { cargoColumns } from '@/common/grid/columns';
import { useLanguages } from '@/common/languages/hooks';
import { NAME_LENGTH, namesEdit, namesLine } from '@/common/menu/names';
import type { ListChoice } from './types';

/** The largest number that the backend keeps. */
export const MOST = 2 ** 31 - 1;

/** `rows` are those that the backend has, among which a code is unique. `canSwitch` is false while nothing can be changed. */
export function useChoiceColumns(rows: ListChoice[] | undefined, canSwitch: boolean): ListColumn<ListChoice>[] {
  const t = useTranslations('choiceList');
  const common = useTranslations('common');
  const languages = useLanguages();
  const wrongCode = (code: string) => (!/^[A-Z0-9-]+$/.test(code) ? 'Pattern' : rows?.some((one) => one.code === code) ? 'codeUsed' : undefined);
  const make = cargoColumns<ListChoice>(t);
  return [
    make.record('code', { width: 150, edit: { required: true, most: 20, upperCase: true, when: (_, isNew) => isNew, check: wrongCode } }),
    make.text('name', { header: common('name'), edit: { required: true, most: NAME_LENGTH } }),
    { key: 'names', header: common('otherNames'), cell: ({ names }) => namesLine(names), edit: namesEdit<ListChoice>(languages, common('language'), ({ names }) => names, (one, names) => ({ ...one, names })) },
    {
      key: 'sortOrder', header: t('sortOrder'), width: 90, onNew: true, cell: ({ sortOrder }) => sortOrder,
      edit: { number: true, required: true, value: ({ sortOrder }) => String(sortOrder), put: (one, value) => ({ ...one, sortOrder: Number(value) }), check: (value) => (Number(value) <= MOST ? undefined : 'invalid') },
    },
    {
      key: 'active', header: t('active'), width: 90, onNew: true,
      cell: ({ code, active }) => <CellSwitch checked={active} disabled={!canSwitch} aria-label={t('activeOf', { code })} data-testid={`active-${code}`} />,
      edit: { toggle: true, value: ({ active }) => String(active), put: (one, value) => ({ ...one, active: value === 'true' }) },
    },
    make.text('remark', { edit: { most: 200 } }),
    { key: 'product', header: t('from'), width: 110, onNew: true, cell: ({ product }) => <StatusLabel tone={product ? 'neutral' : 'info'}>{t(product ? 'product' : 'own')}</StatusLabel> },
  ];
}
