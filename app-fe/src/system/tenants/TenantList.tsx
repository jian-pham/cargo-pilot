'use client';
import { CalendarRangeIcon, DatabaseIcon, HistoryIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { NewButton } from '@/common/components/NewButton';
import { showDate } from '@/common/form/date';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { type State, StateLabel } from '../shell/StateLabel';
import { useListSearch } from '../shell/useListSearch';
import { useTenants } from './hooks';
import { usePlaceNames } from '@/common/form/places';
import { TenantPanel } from './TenantPanel';
import type { TenantRow } from './types';

const STATES: State[] = ['PREPARING', 'ACTIVE', 'SUSPENDED', 'CLOSED'];

export function TenantList() {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const nav = useNavigate();
  const panel = useSystemPanel('tenants', /^[a-z][a-z0-9-]*$/);
  const places = usePlaceNames();
  const [search, change] = useListSearch('state', 'customer');
  // The address may hold anything.
  const state = STATES.find((known) => known === search.state);
  const query = useTenants({ q: search.q, page: search.page, state, customer: search.customer || undefined });
  const states = [{ value: null, label: t('anyState') }, ...STATES.map((value) => ({ value, label: system(value) }))];
  const make = cargoColumns<TenantRow>(t);
  const columns: ListColumn<TenantRow>[] = [
    make.record('code', { header: system('code') }),
    make.text('name', { header: system('displayName') }),
    { key: 'customer', header: t('customer'), cell: (row) => row.customerName },
    { key: 'country', header: t('country'), cell: (row) => places.country(row.country) },
    { key: 'package', header: t('package'), cell: (row) => row.packageName ?? t('noPackage') },
    { key: 'endsOn', header: t('endsOn'), cell: (row) => (row.endsOn ? showDate(row.endsOn) : row.packageName && t('noEnd')) },
    { key: 'state', header: system('state'), cell: (row) => <StateLabel state={row.state} /> },
  ];
  const actions = useRecordActions<TenantRow>(panel, { id: (row) => row.code, name: (row) => row.code, canEdit: () => true, more: (row) => [
    { key: 'connection', label: t('connection'), icon: DatabaseIcon, run: () => panel.open(row.code, { view: 'connection' }) },
    { key: 'subscriptions', label: t('subscriptions'), icon: CalendarRangeIcon, run: () => panel.open(row.code, { view: 'subscriptions' }) },
    { key: 'log', label: t('seeLog'), icon: HistoryIcon, run: () => nav.push(`log?tenant=${encodeURIComponent(row.code)}`) },
  ] });
  return (
    <ListWithPanel panel={panel} record={<TenantPanel panel={panel} />}>
      <Page title={system('tenants')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <Select items={states} value={state ?? null} onValueChange={(value) => change({ state: value ?? '' })}>
            <SelectTrigger data-testid="filter-state" aria-label={system('state')} className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {states.map(({ value, label }) => <SelectItem key={label} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
          <NewButton onClick={() => nav.push('tenants/new')} />
        </SearchForm>
        {search.customer && (
          <Button variant="secondary" size="sm" className="justify-self-start" data-testid="action-clear-customer" onClick={() => change({ customer: '' })}>
            {t('ofCustomer', { code: search.customer })}<XIcon aria-label={t('clearCustomer')} />
          </Button>
        )}
        <CargoListGrid columns={columns} query={query} rowKey={(row) => row.code} actions={actions} onPage={(page) => change({ page })}
          empty={t(search.q || state || search.customer ? 'noMatch' : 'empty')} />
      </Page>
    </ListWithPanel>
  );
}
