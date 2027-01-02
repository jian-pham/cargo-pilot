import { useTranslations } from 'next-intl';
import { showDate } from '@/common/form/date';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { showAmount } from '@/common/form/amount';
import type { Bl } from '../types';

export function useBlColumns(): ListColumn<Bl>[] {
  const t = useTranslations('demoBl');
  const make = cargoColumns<Bl>(t);
  const money = (key: 'receivable' | 'profit'): ListColumn<Bl> => ({ key, header: t(key), align: 'right', cell: (bl) => `${showAmount(bl[key])} ${bl.currency}` });
  return [
    make.record('number'), make.text('masterNumber'), make.text('customer'), make.text('consignee'), make.text('loading'), make.text('discharge'),
    { key: 'departure', header: t('departure'), cell: (bl) => bl.departure && showDate(bl.departure) },
    money('receivable'), money('profit'),
  ];
}
