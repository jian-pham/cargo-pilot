'use client';
import { Building2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { EditButtons } from '@/common/grid/EditButtons';
import { useRowEditing } from '@/common/grid/rowEditing';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { StateLabel } from '../shell/StateLabel';
import { useListSearch } from '../shell/useListSearch';
import { useCustomers, useSaveCustomer } from './hooks';
import { CustomerPanel } from './CustomerPanel';
import type { Customer } from './types';

const BLANK: Customer = { id: 0, code: '', name: '', contact: null, state: 'ACTIVE', tenants: 0, version: 0 };

export function CustomerList() {
  const t = useTranslations('customers');
  const system = useTranslations('system');
  const nav = useNavigate();
  const panel = useSystemPanel('customers');
  const [search, change] = useListSearch();
  const { mutateAsync: save } = useSaveCustomer();
  const editing = useRowEditing<Customer>({
    scope: JSON.stringify(search),
    save: async (customer, typed, isNew) => {
      const { code = customer.code, name, contact } = typed;
      return (await save({ customer: isNew ? null : customer, input: { code, name: name!, contact: contact || null } })).data.code;
    },
  });
  const query = useCustomers(search);
  const make = cargoColumns<Customer>(t);
  const columns: ListColumn<Customer>[] = [
    make.record('code', { header: system('code'), edit: { required: true, most: 30, upperCase: true, when: (_, isNew) => isNew } }),
    make.text('name', { header: system('displayName'), edit: { required: true, most: 200 } }),
    make.text('contact', { edit: { most: 200 } }),
    make.text('tenants'),
    { key: 'state', header: system('state'), cell: (c) => <StateLabel state={c.state} /> },
  ];
  const actions = useRecordActions<Customer>(panel, { id: (c) => c.id, name: (c) => c.code, canEdit: () => true, editRow: (c, column) => editing.open(c.code, column),
    more: (c) => [{ key: 'tenants', label: t('seeTenants'), icon: Building2Icon, run: () => nav.push(`tenants?customer=${encodeURIComponent(c.code)}`) }] });
  return (
    <ListWithPanel panel={panel} record={<CustomerPanel panel={panel} />}>
      <Page title={system('customers')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <EditButtons editing={editing} rows={query.data?.data} rowKey={(c) => c.code} actions={actions} add={{ run: () => { if (panel.id) panel.close(); editing.add(BLANK); } }} />
        </SearchForm>
        <CargoListGrid columns={columns} query={query} rowKey={(c) => c.code} actions={actions} editing={editing} onPage={(page) => change({ page })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
