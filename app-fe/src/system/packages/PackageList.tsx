'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { ListWithPanel, RecordLink } from '@/common/components/RecordPanel';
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
  const columns: ListColumn<Package>[] = [
    { key: 'code', header: system('code'), cell: (p) => <RecordLink panel={panel} id={p.id}>{p.code}</RecordLink> },
    { key: 'name', header: system('displayName'), cell: (p) => p.name },
    { key: 'maxUsers', header: t('maxUsers'), cell: (p) => p.maxUsers },
    {
      key: 'programs', header: t('programs'), wrap: true,
      cell: (p) => p.programs.map((code) => programs?.find((program) => program.code === code)?.name ?? code).join(', '),
    },
    { key: 'tenants', header: t('tenants'), cell: (p) => p.tenants },
  ];
  return (
    <ListWithPanel panel={panel} record={<PackagePanel panel={panel} />}>
      <Page title={system('packages')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <NewButton onClick={() => panel.open('new')} />
        </SearchForm>
        <ListTable columns={columns} query={usePackages(search)} rowKey={(p) => p.code} onOpen={(row) => panel.open(row.id)} onPage={(page) => change({ page })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
