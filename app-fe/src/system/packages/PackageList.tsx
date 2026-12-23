'use client';
import { PlusIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePackages, usePrograms } from './hooks';
import type { Package } from './types';

export function PackageList() {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const router = useRouter();
  const [search, change] = useListSearch();
  const programs = usePrograms().data?.data;
  const columns: ListColumn<Package>[] = [
    { key: 'code', header: system('code'), cell: (p) => <PageLink href={`/system/packages/${p.id}`} className="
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
        <Button data-testid="action-new" onClick={() => router.push('/system/packages/new')}><PlusIcon aria-hidden />{common('new')}</Button>
      </SearchForm>
      <ListTable columns={columns} query={usePackages(search)} rowKey={(p) => p.code} onPage={(page) => change({ page })}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </Page>
  );
}
