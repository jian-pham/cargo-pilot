'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Notice } from '@/common/components/Notice';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { useStartingRoles } from './hooks';
import type { StartingRole } from './types';

export function StartingRoleList() {
  const t = useTranslations('startingRoles');
  const system = useTranslations('system');
  const columns: ListColumn<StartingRole>[] = [
    { key: 'code', header: system('code'), cell: (role) => <PageLink href={`starting-roles/${role.code}`} className="
      font-medium text-primary
      hover:underline
    ">{role.code}</PageLink> },
    { key: 'name', header: system('displayName'), cell: (role) => role.name },
  ];
  return (
    <Page title={system('starting-roles')}>
      <Notice tone="info">{t('onlyNew')}</Notice>
      <CargoListGrid columns={columns} query={useStartingRoles()} rowKey={(role) => role.code} empty={t('empty')} />
    </Page>
  );
}
