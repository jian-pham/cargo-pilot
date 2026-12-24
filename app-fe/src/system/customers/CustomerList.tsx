'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { ListWithPanel, RecordLink } from '@/common/components/RecordPanel';
import { NewButton } from '@/common/components/NewButton';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { StateLabel } from '../shell/StateLabel';
import { useListSearch } from '../shell/useListSearch';
import { useCustomers } from './hooks';
import { CustomerPanel } from './CustomerPanel';
import type { Customer } from './types';

export function CustomerList() {
  const t = useTranslations('customers');
  const system = useTranslations('system');
  const panel = useSystemPanel('customers');
  const [search, change] = useListSearch();
  const columns: ListColumn<Customer>[] = [
    { key: 'code', header: system('code'), cell: (c) => <RecordLink panel={panel} id={c.id}>{c.code}</RecordLink> },
    { key: 'name', header: system('displayName'), cell: (c) => c.name },
    { key: 'contact', header: t('contact'), cell: (c) => c.contact },
    { key: 'tenants', header: t('tenants'), cell: (c) => c.tenants },
    { key: 'state', header: system('state'), cell: (c) => <StateLabel state={c.state} /> },
  ];
  return (
    <ListWithPanel panel={panel} record={<CustomerPanel panel={panel} />}>
      <Page title={system('customers')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <NewButton onClick={() => panel.open('new')} />
        </SearchForm>
        <ListTable columns={columns} query={useCustomers(search)} rowKey={(c) => c.code} onOpen={(row) => panel.open(row.id)} onPage={(page) => change({ page })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
