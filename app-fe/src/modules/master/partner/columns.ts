import { useTranslations } from 'next-intl';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { choiceName } from '@/common/settings/fields';
import type { Choice } from '@/common/settings/types';
import type { Partner } from './types';

/** `groups` name the group of a partner. */
export function usePartnerColumns(groups: Choice[]): ListColumn<Partner>[] {
  const t = useTranslations('partner');
  const make = cargoColumns<Partner>(t);
  return [
    make.record('code'),
    make.text('name'),
    { key: 'partnerGroup', header: t('partnerGroup'), cell: (p) => p.partnerGroup && choiceName(groups, p.partnerGroup) },
    make.text('taxId'),
    make.text('email'),
    make.active((p) => p.active),
  ];
}
