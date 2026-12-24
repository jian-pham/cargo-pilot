'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { StatusLabel } from '@/common/components/StatusLabel';
import { tabName, withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { useUsersOfOffice } from '../users/hooks';
import type { User } from '../users/types';

/** Who works in this office, active or not. A name leads to the screen of users. */
export function OfficeUsers({ office }: { office: string }) {
  const t = useTranslations('user');
  const [page, setPage] = useState(0);
  const columns: ListColumn<User>[] = [
    { key: 'loginId', header: t('loginId'), cell: (u) => <AppLink href={tabName('ADM_ORG_USR') + withOpen('', u.id)} className="
      font-medium text-primary
      hover:underline
    ">{u.loginId}</AppLink> },
    { key: 'displayName', header: t('displayName'), cell: (u) => u.displayName },
    { key: 'status', header: t('status'), cell: (u) => <StatusLabel tone={u.active ? 'success' : 'neutral'}>{t(u.active ? 'active' : 'inactive')}</StatusLabel> },
  ];
  return <ListTable columns={columns} query={useUsersOfOffice(office, page)} rowKey={(u) => u.id} onPage={setPage} empty={useTranslations('office')('nobody')} />;
}
