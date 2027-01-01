import { useTranslations } from 'next-intl';
import { usePlaces } from '@/common/form/places';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { amount, showAmount } from '@/common/form/amount';
import { OrderStateLabel } from './components/OrderStateLabel';
import { isOpen } from './state';
import type { Order } from './types';

/**
 * All that any company has. Which of them a company sees is in `opts.ts`. A cell rests where the choices of its order have no such field, and
 * in every order that is issued or cancelled. */
export function useOrderColumns(): ListColumn<Order>[] {
  const t = useTranslations('demoOrder');
  const { currencies } = usePlaces();
  const make = cargoColumns<Order>(t);
  const madeWith = (option: string, choice: string) => (order: Order) => order.choices[option] === choice;
  const money = (key: 'net' | 'tax' | 'withheld' | 'total'): ListColumn<Order> => ({ key, header: t(key), align: 'right', cell: (order) => `${showAmount(order[key])} ${order.currency}` });
  const columns: ListColumn<Order>[] = [
    make.record('number', { edit: { required: true, most: 20, upperCase: true, when: madeWith('demo.number', 'TYPED') } }),
    { key: 'state', header: t('state'), cell: ({ state }) => <OrderStateLabel state={state} /> },
    make.text('invoiceNumber'),
    make.text('customer', { edit: { required: true, most: 100 } }),
    make.text('city', { edit: { most: 100, when: madeWith('demo.place', 'CITY') } }),
    make.text('port', { edit: { required: true, most: 100, when: madeWith('demo.place', 'PORT') } }),
    make.text('taxNumber', { edit: { required: true, most: 30, when: (order) => order.choices['demo.tax'] !== 'NONE' } }),
    make.text('currency', { edit: { required: true, options: () => currencies, when: madeWith('demo.currency', 'ANY') } }),
    make.text('rate', { edit: { check: (value) => amount({ value }), when: madeWith('demo.currency', 'ANY') } }),
    money('net'), money('tax'), money('withheld'), money('total'),
    { key: 'localTotal', header: t('localTotal'), align: 'right', cell: (order) => `${showAmount(order.localTotal)} ${order.localCurrency}` },
    { key: 'tasks', header: t('tasks'), align: 'right', cell: (order) => order.tasks },
    make.text('note', { edit: { most: 200 } }),
  ];
  return columns.map((column) => {
    const { edit } = column;
    return edit ? { ...column, edit: { ...edit, when: (order, isNew) => isOpen(order) && (edit.when?.(order, isNew) ?? true) } } : column;
  });
}
