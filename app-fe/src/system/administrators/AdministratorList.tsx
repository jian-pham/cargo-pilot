'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { ActiveLabel } from './ActiveLabel';
import { AdministratorPanel } from './AdministratorPanel';
import { useAdministrators } from './hooks';
import type { Administrator } from './types';

export function AdministratorList() {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const panel = useSystemPanel('administrators');
  const [search, change] = useListSearch();
  const columns: ListColumn<Administrator>[] = [
    { key: 'loginId', header: t('loginId'), cell: (a) => <span className="font-medium">{a.loginId}</span> },
    { key: 'displayName', header: system('displayName'), cell: (a) => a.displayName },
    { key: 'state', header: system('state'), cell: (a) => <ActiveLabel active={a.active} /> },
  ];
  const actions = useRecordActions<Administrator>(panel, { id: (a) => a.id, name: (a) => a.loginId, canEdit: () => true });
  return (
    <ListWithPanel panel={panel} record={<AdministratorPanel panel={panel} />}>
      <Page title={system('administrators')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <NewButton onClick={() => panel.open('new')} />
        </SearchForm>
        <CargoListGrid columns={columns} query={useAdministrators(search)} rowKey={(a) => a.loginId} actions={actions} onPage={(page) => change({ page })}
          empty={t('noMatch', { q: search.q })} />
      </Page>
    </ListWithPanel>
  );
}
