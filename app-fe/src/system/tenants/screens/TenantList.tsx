'use client';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { NewButton } from '@/common/components/record/NewButton';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { useNavigate } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { useSystemPanel } from '../../shell/navigation';
import { Page } from '../../shell/Page';
import { STATES } from '../../shell/StateLabel';
import { useListSearch } from '../../shell/useListSearch';
import { useTenantColumns } from '../columns';
import { StateFilter } from '../components/StateFilter';
import { TenantPanel } from '../components/TenantPanel';
import { useTenants } from '../hooks';
import type { TenantRow } from '../types';

export function TenantList() {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const nav = useNavigate();
  const panel = useSystemPanel('tenants', /^[a-z][a-z0-9-]*$/);
  const [search, change] = useListSearch('state', 'customer');
  // The address may hold anything.
  const state = STATES.find((known) => known === search.state);
  const query = useTenants({ q: search.q, page: search.page, size: search.size, state, customer: search.customer || undefined });
  const columns = useTenantColumns();
  const actions = useRecordActions<TenantRow>(panel, { id: (row) => row.code });
  return (
    <ListWithPanel panel={panel} record={<TenantPanel panel={panel} />}>
      <Page title={system('tenants')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <StateFilter state={state} onChange={(value) => change({ state: value ?? '' })} />
          <NewButton onClick={() => nav.push('tenants/new')} />
        </SearchForm>
        {search.customer && (
          <Button variant="secondary" size="sm" className="justify-self-start" data-testid="action-clear-customer" onClick={() => change({ customer: '' })}>
            {t('ofCustomer', { code: search.customer })}<XIcon aria-label={t('clearCustomer')} />
          </Button>
        )}
        <CargoListGrid columns={columns} query={query} rowKey={(row) => row.code} actions={actions} onPage={change}
          empty={t(search.q || state || search.customer ? 'noMatch' : 'empty')} />
      </Page>
    </ListWithPanel>
  );
}
