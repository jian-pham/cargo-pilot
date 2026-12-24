'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { NewButton } from '@/common/components/NewButton';
import { SearchForm } from '@/common/form/SearchForm';
import { PageLink } from '../shell/leave';
import { useSystemRouter } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms } from '../programs/hooks';
import { usePackages } from './hooks';
import type { Package } from './types';

export function PackageList() {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const router = useSystemRouter();
  const [search, change] = useListSearch();
  const programs = usePrograms().data?.data;
  const columns: ListColumn<Package>[] = [
    { key: 'code', header: system('code'), cell: (p) => <PageLink href={`packages/${p.id}`} className="
      font-medium text-primary
      hover:underline
    ">{p.code}</PageLink> },
    { key: 'name', header: system('displayName'), cell: (p) => p.name },
    { key: 'maxUsers', header: t('maxUsers'), cell: (p) => p.maxUsers },
    {
      key: 'programs', header: t('programs'), wrap: true,
      cell: (p) => p.programs.map((code) => programs?.find((program) => program.code === code)?.name ?? code).join(', '),
    },
    { key: 'tenants', header: t('tenants'), cell: (p) => p.tenants },
  ];
  return (
    <Page title={system('packages')}>
      <SearchForm q={search.q} onSearch={(q) => change({ q })}>
        <NewButton onClick={() => router.push('packages/new')} />
      </SearchForm>
      <ListTable columns={columns} query={usePackages(search)} rowKey={(p) => p.code} onPage={(page) => change({ page })}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </Page>
  );
}
