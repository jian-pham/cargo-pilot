'use client';
import { PlusIcon, XIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { showDate } from '@/common/form/date';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { type State, StateLabel } from '../shell/StateLabel';
import { useListSearch } from '../shell/useListSearch';
import { useTenants } from './hooks';
import { usePlaceNames } from './places';
import type { TenantRow } from './types';

const STATES: State[] = ['PREPARING', 'ACTIVE', 'SUSPENDED', 'CLOSED'];

export function TenantList() {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const router = useRouter();
  const places = usePlaceNames();
  const [search, change] = useListSearch('state', 'customer');
  // The address may hold anything.
  const state = STATES.find((known) => known === search.state);
  const query = useTenants({ q: search.q, page: search.page, state, customer: search.customer || undefined });
  const states = [{ value: null, label: t('anyState') }, ...STATES.map((value) => ({ value, label: system(value) }))];
  const columns: ListColumn<TenantRow>[] = [
    { key: 'code', header: system('code'), cell: (row) => <PageLink href={`/system/tenants/${row.code}`} className="
      font-medium text-primary
      hover:underline
    ">{row.code}</PageLink> },
    { key: 'name', header: system('displayName'), cell: (row) => row.name, className: 'whitespace-normal' },
    { key: 'customer', header: t('customer'), cell: (row) => row.customerName, className: 'whitespace-normal' },
    { key: 'country', header: t('country'), cell: (row) => places.country(row.country) },
    { key: 'package', header: t('package'), cell: (row) => row.packageName ?? t('noPackage') },
    { key: 'endsOn', header: t('endsOn'), cell: (row) => (row.endsOn ? showDate(row.endsOn) : row.packageName && t('noEnd')) },
    { key: 'state', header: system('state'), cell: (row) => <StateLabel state={row.state} /> },
  ];
  return (
    <Page title={system('tenants')}>
      <SearchForm q={search.q} onSearch={(q) => change({ q })}>
        <Select items={states} value={state ?? null} onValueChange={(value) => change({ state: value ?? '' })}>
          <SelectTrigger data-testid="filter-state" aria-label={system('state')} className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {states.map(({ value, label }) => <SelectItem key={label} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button data-testid="action-new" onClick={() => router.push('/system/tenants/new')}><PlusIcon aria-hidden />{common('new')}</Button>
      </SearchForm>
      {search.customer && (
        <Button variant="secondary" size="sm" className="justify-self-start" data-testid="action-clear-customer" onClick={() => change({ customer: '' })}>
          {t('ofCustomer', { code: search.customer })}<XIcon aria-label={t('clearCustomer')} />
        </Button>
      )}
      <ListTable columns={columns} query={query} rowKey={(row) => row.code} onPage={(page) => change({ page })}
        empty={t(search.q || state || search.customer ? 'noMatch' : 'empty')} />
    </Page>
  );
}
