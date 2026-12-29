'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice, SaveFailure } from '@/common/components/feedback/SaveFailure';
import { required } from '@/common/form/validators';
import { RightsTable } from '@/common/rights/RightsTable';
import { Card, CardContent } from '@/common/ui/card';
import { FieldSet } from '@/common/ui/field';
import { usePlaces } from '../hooks';
import type { RoleControls } from '../types';
import { useRoleEditor } from '../useRoleEditor';
import { RoleHeader } from './RoleHeader';

type Props = { table: RoleControls; isNew: boolean; nth: number; tabKey: string; canWrite: boolean };

export function RoleEditor({ canWrite, ...start }: Props) {
  const t = useTranslations('role');
  const common = useTranslations('common');
  const failures = useTranslations('failures');
  const { saved, title, form, save, remove, latest, reload, deleteRole } = useRoleEditor(start);
  const places = usePlaces();
  const [asking, setAsking] = useState(false);
  const canChange = canWrite && !saved?.role.system;
  return (
    <div className="grid max-w-4xl gap-4">
      <RoleHeader title={title} role={saved?.role ?? null} canWrite={canWrite} canDelete={canChange} deleting={remove.isPending} onDelete={() => setAsking(true)} />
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
            {(field) => <RightsTable places={places} controls={(saved ?? start.table).controls} chosen={field.state.value} disabled={!canChange} onChange={field.handleChange} />}
          </form.AppField>
          {save.isError && <SaveFailure error={save.error} onReload={saved ? () => void reload(saved.role.id) : undefined} />}
          {latest.isError && <FailureNotice error={latest.error} before={failures('notRefreshed')} />}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          {canChange && <form.SubmitButton className="justify-self-start">{common('save')}</form.SubmitButton>}
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={asking} title={t('deleteTitle', { name: saved?.role.name ?? '' })} text={t('deleteText')} action={t('delete')}
        onCancel={() => setAsking(false)} onConfirm={() => { if (!saved) return; setAsking(false); void deleteRole(saved.role.id); }} />
    </div>
  );
}
