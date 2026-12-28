'use client';
import { useTranslations } from 'next-intl';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { ActiveLabel } from './components/ActiveLabel';
import type { Administrator } from './types';

export function useAdministratorColumns(): ListColumn<Administrator>[] {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  return [
    { key: 'loginId', header: t('loginId'), cell: (a) => <span className="font-medium">{a.loginId}</span>,
      edit: { value: (a) => a.loginId, required: true, most: 50, when: (_, isNew) => isNew, put: (a, loginId) => ({ ...a, loginId }) } },
    { key: 'displayName', header: system('displayName'), cell: (a) => a.displayName, edit: { value: (a) => a.displayName, required: true, most: 100, put: (a, displayName) => ({ ...a, displayName }) } },
    { key: 'state', header: system('state'), cell: (a) => <ActiveLabel active={a.active} />,
      edit: {
        value: (a) => String(a.active), required: true, field: 'active', when: (_, isNew) => !isNew, put: (a, active) => ({ ...a, active: active === 'true' }),
        options: () => [{ value: 'true', label: system('ACTIVE') }, { value: 'false', label: t('inactive') }],
      } },
  ];
}
