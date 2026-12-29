'use client';
import { useTranslations } from 'next-intl';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/record/NewButton';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { formatFilters, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useBillColumns } from '../columns';
import { BillPanel } from '../components/BillPanel';
import { useBillList } from '../hooks';
import type { Bill } from '../types';

/** For trying the logic options (02-design/logic-options.md), not the invoices of the product. */
export function BillList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
  const t = useTranslations('trialBill');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const panel = useRecordPanel('ACC_OPR_TRL', address);
  const change = (part: Partial<typeof search>) => nav.push(tabName('ACC_OPR_TRL') + withOpen(formatFilters({ ...search, page: 0, ...part }), panel.id));
  const actions = useRecordActions<Bill>(panel, { id: (bill) => bill.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<BillPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>
        <PageButtons place="LIST" buttons={buttons} />
        {can('trial-bill:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid columns={useBillColumns()} query={useBillList(search)} rowKey={(bill) => bill.id} actions={actions} onPage={change} empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </ListWithPanel>
  );
}
