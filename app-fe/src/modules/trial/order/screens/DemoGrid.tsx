'use client';
import { useTranslations } from 'next-intl';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import { formatFilters, parseListSearch, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useOrderColumns } from '../columns';
import { DemoPage } from '../components/DemoPage';
import { useOrders, useSaveOrders } from '../hooks';
import type { Order } from '../types';

export const DemoGridScreen = (props: Pick<ScreenProps, 'search' | 'can'>) => <DemoPage><OrderTable {...props} /></DemoPage>;

const rowKey = ({ id }: Order) => String(id);

/** The orders of both forms, edited cell by cell. The question before saving follows the options too, so this stands inside `DemoPage`. */
function OrderTable({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('demoOrder');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const change = (part: Partial<typeof search>) => nav.push(tabName('ACC_OPR_DGR') + formatFilters({ ...search, page: 0, ...part }));
  const { mutateAsync: submit } = useSaveOrders();
  const table = useTableEditing<Order>({ rowKey, submit, name: ({ number }) => number ?? '' });
  return (
    <>
      <p className="text-muted-foreground">{t('gridText')}</p>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>{can('demo-grid:write') && <TableButtons table={table} />}</SearchForm>
      <CargoListGrid columns={useOrderColumns()} query={useOrders(search)} rowKey={rowKey} table={can('demo-grid:write') ? table : undefined} onPage={change}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </>
  );
}
