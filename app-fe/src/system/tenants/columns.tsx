'use client';
import { useTranslations } from 'next-intl';
import { showDate } from '@/common/form/date';
import { usePlaceNames } from '@/common/form/places';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { StateLabel } from '../shell/StateLabel';
import type { TenantRow } from './types';

export function useTenantColumns(): ListColumn<TenantRow>[] {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const places = usePlaceNames();
  const make = cargoColumns<TenantRow>(t);
  return [
    make.record('code', { header: system('code') }),
    make.text('name', { header: system('displayName') }),
    { key: 'customer', header: t('customer'), cell: (row) => row.customerName },
    { key: 'country', header: t('country'), cell: (row) => places.country(row.country) },
    { key: 'package', header: t('package'), cell: (row) => row.packageName ?? t('noPackage') },
    { key: 'endsOn', header: t('endsOn'), cell: (row) => (row.endsOn ? showDate(row.endsOn) : row.packageName && t('noEnd')) },
    { key: 'state', header: system('state'), cell: (row) => <StateLabel state={row.state} /> },
  ];
}
