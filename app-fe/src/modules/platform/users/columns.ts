import { useTranslations } from 'next-intl';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import type { User } from './types';

export function useUserColumns(): ListColumn<User>[] {
  const t = useTranslations('user');
  const make = cargoColumns<User>(t);
  return [
    make.record('loginId'),
    make.text('displayName'),
    { key: 'office', header: t('office'), cell: (u) => u.office.name },
    { key: 'roles', header: t('roles'), cell: (u) => u.roles.map((role) => role.name).join(', ') },
    make.active((u) => u.active),
  ];
}
