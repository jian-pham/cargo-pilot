'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { MenuEditor } from '@/common/menu/MenuEditor';
import { systemApi } from '../session/client';
import { Page } from '../shell/Page';
import { useStartingRights, useStartingRoles } from '../starting-roles/hooks';

/** The menu that every company starts from. It is seen as the starting roles of a new company see it. */
export function SystemMenu() {
  const system = useTranslations('system');
  const roles = useStartingRoles().data?.data ?? [];
  const [role, setRole] = useState<string | null>(null);
  const table = useStartingRights(role).data?.data;
  const given = useMemo(() => new Set(table?.controls.filter((control) => control.given).map(({ programCode }) => programCode)), [table]);
  const sees = useCallback((program: string) => given.has(program), [given]);
  return (
    <Page title={system('menu')}>
      <MenuEditor api={systemApi} prefix="S_" canWrite canReset={false} viewer={{ roles: roles.map(({ code, name }) => ({ value: code, label: name })), role, onRole: setRole, sees: table ? sees : null }} />
    </Page>
  );
}
