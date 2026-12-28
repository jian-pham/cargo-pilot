'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { type Paging, tabName, withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { useUsersOfOffice } from '../../users/hooks';
import type { User } from '../../users/types';

/** Who works in this office, active or not. A name leads to the screen of users. */
export function OfficeUsers({ office }: { office: string }) {
  const t = useTranslations('user');
  const [paging, setPaging] = useState<Paging>({ page: 0 });
  const make = cargoColumns<User>(t);
  const columns: ListColumn<User>[] = [
    { key: 'loginId', header: t('loginId'), cell: (u) => <AppLink href={tabName('ADM_ORG_USR') + withOpen('', u.id)} className="
      font-medium text-primary
      hover:underline
    ">{u.loginId}</AppLink> },
    make.text('displayName'),
    make.active((u) => u.active),
  ];
  return <CargoListGrid columns={columns} query={useUsersOfOffice(office, paging)} rowKey={(u) => u.id} onPage={(next) => setPaging({ ...paging, ...next })} empty={useTranslations('office')('nobody')} />;
}
