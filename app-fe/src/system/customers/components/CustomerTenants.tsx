'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { type Paging, withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { StateLabel } from '../../shell/StateLabel';
import { useTenants } from '../../tenants/hooks';
import type { TenantRow } from '../../tenants/types';

/** The tenants of this customer, whatever their state. A code leads to that tenant, over the list of those of the same customer. */
export function CustomerTenants({ customer }: { customer: string }) {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const [paging, setPaging] = useState<Paging>({ page: 0 });
  const make = cargoColumns<TenantRow>(t);
  const columns: ListColumn<TenantRow>[] = [
    { key: 'code', header: system('code'), cell: (row) => <AppLink href={`tenants${withOpen(`?customer=${encodeURIComponent(customer)}`, row.code)}`} className="
      font-medium text-primary
      hover:underline
    ">{row.code}</AppLink> },
    make.text('name', { header: system('displayName') }),
    { key: 'package', header: t('package'), width: 105, cell: (row) => row.packageName ?? t('noPackage') },
    { key: 'state', header: system('state'), width: 130, cell: (row) => <StateLabel state={row.state} /> },
  ];
  return <CargoListGrid columns={columns} query={useTenants({ ...paging, customer })} rowKey={(row) => row.code} onPage={(next) => setPaging({ ...paging, ...next })}
    empty={useTranslations('customers')('noTenants')} />;
}
