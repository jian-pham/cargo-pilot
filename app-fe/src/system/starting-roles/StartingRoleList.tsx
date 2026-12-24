'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useStartingRoles } from './hooks';
import { StartingRolePanel } from './StartingRolePanel';
import type { StartingRole } from './types';

export function StartingRoleList() {
  const t = useTranslations('startingRoles');
  const system = useTranslations('system');
  const panel = useSystemPanel('starting-roles', /^[A-Z0-9_]{1,30}$/);
  const make = cargoColumns<StartingRole>(system);
  const columns: ListColumn<StartingRole>[] = [make.record('code'), make.text('name', { header: system('displayName') })];
  const actions = useRecordActions<StartingRole>(panel, { id: (role) => role.code, name: (role) => role.code, canEdit: () => true });
  return (
    <ListWithPanel panel={panel} record={<StartingRolePanel panel={panel} />}>
      <Page title={system('starting-roles')}>
        <Notice tone="info">{t('onlyNew')}</Notice>
        <CargoListGrid columns={columns} query={useStartingRoles()} rowKey={(role) => role.code} actions={actions} empty={t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
