'use client';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { api } from '@/common/api/client';
import { MenuEditor } from '@/common/menu/MenuEditor';
import { ENTRY_ID } from '@/common/menu/tree';
import { formatListSearch, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useAppContext } from '../hooks';
import { useRoleControls } from '../roles/hooks';
import { roleListQuery } from '../roles/queries';

/** ADM_MNU_MST: the menu of this company. A menu can be seen as a role sees it by whoever may also see the roles. */
export function MenuScreen({ can, search }: Pick<ScreenProps, 'can' | 'search'>) {
  const programs = useAppContext({ refetchOnMount: false }).data?.data.programs ?? [];
  const seesRoles = programs.some(({ controls }) => controls.some(({ code }) => code === 'role:read'));
  const roles = useQuery({ ...roleListQuery(api.get, { q: '', page: 0 }), enabled: seesRoles }).data?.data ?? [];
  const nav = useNavigate();
  const panel = useRecordPanel('ADM_MNU_MST', search, ENTRY_ID);
  const toProgram = (code: string) => tabName('ADM_MNU_PGM') + formatListSearch({ q: code, page: 0 });
  const [role, setRole] = useState<string | null>(null);
  const table = useRoleControls(role ?? '', role !== null).data?.data;
  const given = useMemo(() => table && new Set(table.controls.filter((control) => control.given).map(({ programCode }) => programCode)), [table]);
  const all = table?.role.system ?? false;
  const sees = useCallback((program: string) => all || (given?.has(program) ?? false), [all, given]);
  return (
    <MenuEditor api={api} panel={panel} toProgram={{ href: (code) => nav.href(toProgram(code)), go: (code) => nav.push(toProgram(code)) }} prefix="X_" canWrite={can('menu:write')} canReset
      viewer={{ roles: roles.map(({ id, name }) => ({ value: String(id), label: name })), role, onRole: setRole, sees: table ? sees : null }} />
  );
}
