'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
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
  const make = cargoColumns<Customer>(t);
  const columns: ListColumn<Customer>[] = [
    make.record('code', panel, 'id', { header: system('code') }),
    make.text('name', { header: system('displayName') }),
    make.text('contact'),
    make.text('tenants'),
    { key: 'state', header: system('state'), cell: (c) => <StateLabel state={c.state} /> },
  ];
  return (
    <ListWithPanel panel={panel} record={<CustomerPanel panel={panel} />}>
      <Page title={system('customers')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <NewButton onClick={() => panel.open('new')} />
        </SearchForm>
        <CargoListGrid columns={columns} query={useCustomers(search)} rowKey={(c) => c.code} onOpen={(row) => panel.open(row.id)} onPage={(page) => change({ page })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
