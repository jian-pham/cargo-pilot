'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTabs } from '@/common/navigation/tabs';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { useDeleteRole, useLatestRole, useSaveRole } from './hooks';
import type { RoleControls, RoleInput } from './types';

const valuesOf = (table: RoleControls, isNew: boolean): RoleInput => ({
  code: isNew ? '' : table.role.code, name: isNew ? '' : table.role.name, controls: table.controls.filter(({ given }) => given).map(({ code }) => code),
});

/** One role in its tab: to save it, to start over from what somebody else saved, and to delete it. `nth` counts the new roles that are open. */
export function useRoleEditor({ table, isNew, nth, tabKey }: { table: RoleControls; isNew: boolean; nth: number; tabKey: string }) {
  const t = useTranslations('role');
  const nav = useNavigate();
  const [saved, setSaved] = useState(isNew ? null : table);
  const title = saved?.role.code ?? t('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const becomes = useRecordTab('ADM_ORG_ROL', tabKey, title);
  const save = useSaveRole(saved, (role) => setSaved((now) => now && { ...now, role }));
  const remove = useDeleteRole();
  const latest = useLatestRole();
  const form = useAppForm({
    defaultValues: valuesOf(saved ?? table, !saved),
    onSubmit: async ({ value, formApi }) => {
      latest.reset();
      const before = saved && valuesOf(saved, false);
      const changed = { name: value.name !== before?.name, controls: value.controls.join() !== before?.controls.join() };
      try {
        const data = await save.mutateAsync({ input: value, changed });
        // What was typed while the answer was on its way stays, and stays unsaved.
        if (formApi.state.values === value) formApi.reset(valuesOf(data, false));
        if (!saved) becomes(data.role.id, data.role.code);
        setSaved(data);
      } catch { /* shown below the table */ }
    },
  });

  /** Somebody else was faster: the form starts over from what they saved. */
  async function reload(id: number) {
    try {
      const { data } = await latest.mutateAsync(id);
      form.reset(valuesOf(data, false));
      setSaved(data);
      save.reset();
    } catch { /* shown below the table */ }
  }

  async function deleteRole(id: number) {
    try {
      await remove.mutateAsync(id);
      const { tabs, set } = useTabs.getState();
      nav.push(tabName('ADM_ORG_ROL'));
      set(tabs.filter((tab) => tab.key !== tabKey));
    } catch { /* shown above the form */ }
  }

  return { saved, title, form, save, remove, latest, reload, deleteRole };
}
