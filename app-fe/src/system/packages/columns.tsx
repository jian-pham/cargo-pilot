'use client';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { severalOf, severalText } from '@/common/grid/columnEdit';
import { cargoColumns } from '@/common/grid/columns';
import { useMenuNodes } from '@/common/menu/hooks';
import { usePrograms } from '../programs/hooks';
import { systemApi } from '../session/client';
import type { Package } from './types';

/** The largest that the backend can read. */
const MOST_USERS = 2 ** 31 - 1;

/** `nameOf` gives what a program is called. */
export function usePackageColumns(nameOf: (code: string) => string): ListColumn<Package>[] {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const sellable = usePrograms().data?.data;
  // The names are those of the menu. If they came later, they would close the cell that is open.
  const programs = useMenuNodes(systemApi).isPending ? undefined : sellable;
  const options = useMemo(() => (programs ?? []).filter(({ sold }) => sold).map(({ code }) => ({ value: code, label: nameOf(code) })), [programs, nameOf]);
  const make = cargoColumns<Package>(t);
  return [
    make.record('code', { header: system('code'), edit: { required: true, most: 30, upperCase: true, when: (_, isNew) => isNew } }),
    make.text('name', { header: system('displayName'), edit: { required: true, most: 100 } }),
    {
      key: 'maxUsers', header: t('maxUsers'), cell: (p) => p.maxUsers || null,
      edit: {
        number: true, required: true, value: (p) => (p.maxUsers ? String(p.maxUsers) : ''), put: (p, value) => ({ ...p, maxUsers: Number(value) }),
        check: (value) => (Number(value) <= 0 ? 'Positive' : Number.isInteger(Number(value)) && Number(value) <= MOST_USERS ? undefined : 'invalid'),
      },
    },
    {
      key: 'programs', header: t('programs'), wrap: true, minWidth: 260, cell: (p) => p.programs.map(nameOf).join(', '),
      edit: { several: true, options: () => options, when: () => programs !== undefined, value: (p) => severalText(p.programs), put: (p, value) => ({ ...p, programs: severalOf(value) }) },
    },
    make.text('tenants'),
  ];
}
