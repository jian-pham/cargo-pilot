'use client';
import { PlusIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { StateLabel } from '../shell/StateLabel';
import { useListSearch } from '../shell/useListSearch';
import { useCustomers } from './hooks';
import type { Customer } from './types';

export function CustomerList() {
  const t = useTranslations('customers');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const router = useRouter();
  const [search, change] = useListSearch();
  const columns: ListColumn<Customer>[] = [
    { key: 'code', header: system('code'), cell: (c) => <PageLink href={`/system/customers/${c.id}`} className="
      font-medium text-primary
      hover:underline
    ">{c.code}</PageLink> },
    { key: 'name', header: system('displayName'), cell: (c) => c.name, className: 'whitespace-normal' },
    { key: 'contact', header: t('contact'), cell: (c) => c.contact },
    { key: 'tenants', header: t('tenants'), cell: (c) => c.tenants },
    { key: 'state', header: system('state'), cell: (c) => <StateLabel state={c.state} /> },
  ];
  return (
    <Page title={system('customers')}>
      <SearchForm q={search.q} onSearch={(q) => change({ q })}>
        <Button data-testid="action-new" onClick={() => router.push('/system/customers/new')}><PlusIcon aria-hidden />{common('new')}</Button>
      </SearchForm>
      <ListTable columns={columns} query={useCustomers(search)} rowKey={(c) => c.code} onPage={(page) => change({ page })}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </Page>
  );
}
