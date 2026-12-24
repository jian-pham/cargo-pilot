'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { NewButton } from '@/common/components/NewButton';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms } from '../programs/hooks';
import { usePackages } from './hooks';
import { PackagePanel } from './PackagePanel';
import type { Package } from './types';

export function PackageList() {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const panel = useSystemPanel('packages');
  const [search, change] = useListSearch();
  const programs = usePrograms().data?.data;
  const make = cargoColumns<Package>(t);
  const columns: ListColumn<Package>[] = [
    make.record('code', { header: system('code') }),
    make.text('name', { header: system('displayName') }),
    make.text('maxUsers'),
    {
      key: 'programs', header: t('programs'), wrap: true,
      cell: (p) => p.programs.map((code) => programs?.find((program) => program.code === code)?.name ?? code).join(', '),
    },
    make.text('tenants'),
  ];
  const actions = useRecordActions<Package>(panel, { id: (p) => p.id, name: (p) => p.code, canEdit: () => true });
  return (
    <ListWithPanel panel={panel} record={<PackagePanel panel={panel} />}>
      <Page title={system('packages')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <NewButton onClick={() => panel.open('new')} />
        </SearchForm>
        <CargoListGrid columns={columns} query={usePackages(search)} rowKey={(p) => p.code} actions={actions} onPage={(page) => change({ page })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
