'use client';
import { CopyIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { FailureNotice, SaveFailure } from '@/common/components/SaveFailure';
import { RecordFailure } from '@/common/components/StatePage';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { copyOf, parseCopied, parseNth, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { freeNewRecord, useTabs } from '@/common/navigation/tabs';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { RightsTable } from '@/common/rights/RightsTable';
import { Button } from '@/common/ui/button';
import { Card, CardContent } from '@/common/ui/card';
import { FieldSet } from '@/common/ui/field';
import { useDeleteRole, useLatestRole, usePlaces, useRoleControls, useSaveRole } from '../hooks';
import type { RoleControls, RoleInput } from '../types';

const valuesOf = (table: RoleControls, isNew: boolean): RoleInput => ({
  code: isNew ? '' : table.role.code, name: isNew ? '' : table.role.name, controls: table.controls.filter(({ given }) => given).map(({ code }) => code),
});

/** A new role starts empty, or with the rights of the role that its address names. */
export function RoleForm({ id, search, tabKey, can }: ScreenProps) {
  // Saving gives the tab the number of the new role. The form goes on with what it has, so it keeps the source it started with.
  const [startedNew] = useState(id === 'new');
  const [startedFrom, setStartedFrom] = useState(() => parseCopied(search));
  const from = id === 'new' ? parseCopied(search) : startedFrom;
  if (from !== startedFrom) setStartedFrom(from);
  const { data, error, refetch } = useRoleControls(startedNew ? from : id);
  if (!data) return error ? <RecordFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  return <Editor key={from} table={data.data} isNew={startedNew} nth={parseNth(search)} tabKey={tabKey} canWrite={can('role:write')} />;
}

function Editor({ table, isNew, nth, tabKey, canWrite }: { table: RoleControls; isNew: boolean; nth: number; tabKey: string; canWrite: boolean }) {
  const t = useTranslations('role');
  const common = useTranslations('common');
  const failures = useTranslations('failures');
  const nav = useNavigate();
  const [saved, setSaved] = useState(isNew ? null : table);
  const title = saved?.role.code ?? t('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const becomes = useRecordTab('ADM_ORG_ROL', tabKey, title);
  const save = useSaveRole(saved, (role) => setSaved((now) => now && { ...now, role }));
  const remove = useDeleteRole();
  const latest = useLatestRole();
  const places = usePlaces();
  const [asking, setAsking] = useState(false);
  const canChange = canWrite && !saved?.role.system;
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
    setAsking(false);
    try {
      await remove.mutateAsync(id);
      const { tabs, set } = useTabs.getState();
      nav.push(tabName('ADM_ORG_ROL'));
      set(tabs.filter((tab) => tab.key !== tabKey));
    } catch { /* shown above the form */ }
  }

  return (
    <div className="grid max-w-4xl gap-4">
      <header>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold">{title}</h1>
          {saved && canWrite && (
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" data-testid="action-copy-role" onClick={() => nav.push(copyOf(freeNewRecord('ADM_ORG_ROL'), saved.role.id))}>
                <CopyIcon aria-hidden />{t('copy')}
              </Button>
              {canChange && (
                <Button variant="outline" size="sm" data-testid="action-delete" disabled={remove.isPending} onClick={() => setAsking(true)}><Trash2Icon aria-hidden />{t('delete')}</Button>
              )}
            </div>
          )}
        </div>
        {saved && <p className="mt-1 text-muted-foreground">{saved.role.name}</p>}
      </header>
      {remove.isError && <FailureNotice error={remove.error} />}
      {saved?.role.system ? <Notice tone="info">{t('systemText')}</Notice> : !canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid gap-4">
          <FieldSet disabled={!canChange} className="min-w-0">
            <Card>
              <CardContent className="grid items-start gap-4 @md:grid-cols-2">
                <form.AppField name="code" validators={{ onSubmit: required }}>
                  {(field) => <field.TextInput label={t('code')} maxLength={30} upperCase disabled={!!saved} />}
                </form.AppField>
                <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('name')} maxLength={100} />}</form.AppField>
              </CardContent>
            </Card>
          </FieldSet>
          <form.AppField name="controls">
            {(field) => <RightsTable places={places} controls={(saved ?? table).controls} chosen={field.state.value} disabled={!canChange} onChange={field.handleChange} />}
          </form.AppField>
          {save.isError && <SaveFailure error={save.error} onReload={saved ? () => void reload(saved.role.id) : undefined} />}
          {latest.isError && <FailureNotice error={latest.error} before={failures('notRefreshed')} />}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          {canChange && <form.SubmitButton className="justify-self-start">{common('save')}</form.SubmitButton>}
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={asking} title={t('deleteTitle', { name: saved?.role.name ?? '' })} text={t('deleteText')} action={t('delete')}
        onCancel={() => setAsking(false)} onConfirm={() => { if (saved) void deleteRole(saved.role.id); }} />
    </div>
  );
}
