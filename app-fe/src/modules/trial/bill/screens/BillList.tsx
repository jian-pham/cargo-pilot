'use client';
import { useTranslations } from 'next-intl';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { showDate } from '@/common/form/date';
import { cargoColumns } from '@/common/grid/columns';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { formatFilters, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { showAmount } from '../amount';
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
  const make = cargoColumns<Bill>(t);
  const columns: ListColumn<Bill>[] = [
    make.record('number'),
    { key: 'customerId', header: t('customerId'), cell: (bill) => bill.customerName },
    { key: 'billDate', header: t('billDate'), cell: (bill) => showDate(bill.billDate) },
    { key: 'total', header: t('total'), align: 'right', cell: (bill) => `${showAmount(bill.total)} ${bill.currency}` },
    { key: 'localTotal', header: t('localTotal'), align: 'right', cell: (bill) => `${showAmount(bill.localTotal)} ${bill.localCurrency}` },
    { key: 'vatWay', header: t('vatWay'), cell: (bill) => t(`vatWays.${bill.vatWay}`) },
  ];
  const actions = useRecordActions<Bill>(panel, { id: (bill) => bill.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<BillPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>
        <PageButtons place="LIST" buttons={buttons} />
        {can('trial-bill:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid columns={columns} query={useBillList(search)} rowKey={(bill) => bill.id} actions={actions} onPage={change} empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </ListWithPanel>
  );
}
