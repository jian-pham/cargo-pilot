'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { RecordFailure } from '@/common/components/StatePage';
import { StatusLabel } from '@/common/components/StatusLabel';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { parseNth, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useTabs } from '@/common/navigation/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/common/ui/card';
import { FieldSet } from '@/common/ui/field';
import { HistoryButton } from '@/modules/platform/api';
import { usePartner, useSavePartner } from './hooks';
import type { Partner } from './types';

const GROUPS = [
  { title: 'general', fields: ['code', 'taxId', 'name'] },
  { title: 'contact', fields: ['address', 'email'] },
] as const;
/** The backend's limits. `wide` takes the whole line. */
const FIELDS = {
  code: { maxLength: 20, upperCase: true, required: true, wide: false },
  taxId: { maxLength: 30, upperCase: false, required: false, wide: false },
  name: { maxLength: 200, upperCase: false, required: true, wide: true },
  address: { maxLength: 500, upperCase: false, required: false, wide: true },
  email: { maxLength: 200, upperCase: false, required: false, wide: true },
};

const valuesOf = (partner: Partner | null) => ({
  code: partner?.code ?? '', name: partner?.name ?? '', taxId: partner?.taxId ?? '',
  address: partner?.address ?? '', email: partner?.email ?? '', active: partner?.active ?? true,
});

export function PartnerForm({ id, search, tabKey, can }: ScreenProps) {
  const isNew = id === 'new';
  const { data, error, refetch } = usePartner(id);
  if (error) return <RecordFailure error={error} onRetry={() => void refetch()} />;
  if (!isNew && !data) return <Loading />;
  return <Editor partner={data?.data ?? null} nth={parseNth(search)} tabKey={tabKey} canWrite={can('partner:write')} load={async () => (await refetch()).data?.data} />;
}

type EditorProps = { partner: Partner | null; nth: number; tabKey: string; canWrite: boolean; load: () => Promise<Partner | undefined> };

function Editor({ partner, nth, tabKey, canWrite, load }: EditorProps) {
  const t = useTranslations();
  const nav = useNavigate();
  const [saved, setSaved] = useState(partner);
  const title = saved?.code ?? t('partner.newTitle') + (nth > 1 ? ` ${nth}` : '');

  const rename = (change: { title: string; path?: string; search?: string }) => {
    const { tabs, set } = useTabs.getState();
    set(tabs.map((tab) => (tab.key === tabKey ? { ...tab, ...change } : tab)));
  };
  useEffect(() => {
    if (useTabs.getState().tabs.some((tab) => tab.key === tabKey && tab.title !== title)) rename({ title });
  });

  const save = useSavePartner(saved?.id ?? null);
  const onSaved = (record: Partner) => {
    if (!saved) {
      const path = tabName('MDM_CMP_PTN', record.id);
      // The tab keeps its key, so the form is not mounted again when its address changes.
      rename({ title: record.code, path, search: '' });
      nav.replace(path);
    }
    setSaved(record);
  };

  const form = useAppForm({
    defaultValues: valuesOf(saved),
    onSubmit: ({ value, formApi }) =>
      save.mutateAsync({ ...value, taxId: value.taxId || null, address: value.address || null, email: value.email || null, version: saved?.version ?? 0 },
        {
          onSuccess: (answer) => {
            // What was typed while the answer was on its way stays, and stays unsaved.
            if (formApi.state.values === value) formApi.reset(valuesOf(answer.data));
            onSaved(answer.data);
          },
        }).catch(() => {}),
  });

  /** Starts over from what the backend holds now. */
  async function reload() {
    const now = await load();
    if (!now) return;
    save.reset();
    form.reset(valuesOf(now));
    setSaved(now);
  }

  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid max-w-3xl gap-4">
        <header>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">{title}</h1>
            {saved && <StatusLabel tone={saved.active ? 'success' : 'neutral'}>{t(saved.active ? 'partner.active' : 'partner.inactive')}</StatusLabel>}
            {saved && <div className="ml-auto"><HistoryButton path={`/partners/${saved.id}/history`} name={saved.code} /></div>}
          </div>
          {saved && <p className="mt-1 text-muted-foreground">{saved.name}</p>}
        </header>
        {!canWrite && <Notice tone="info">{t('common.readOnly')}</Notice>}
        <FieldSet disabled={!canWrite} className="min-w-0">
          {GROUPS.map((group) => (
            <Card key={group.title}>
              <CardHeader><CardTitle role="heading" aria-level={2}>{t(`partner.${group.title}`)}</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {group.fields.map((name) => (
                  <form.AppField key={name} name={name} validators={FIELDS[name].required ? { onSubmit: required } : undefined}>
                    {(field) => (
                      <field.TextInput label={t(`partner.${name}`)} maxLength={FIELDS[name].maxLength} upperCase={FIELDS[name].upperCase}
                        className={FIELDS[name].wide ? 'col-span-2' : undefined} />
                    )}
                  </form.AppField>
                ))}
                {group.title === 'general' && (
                  <form.AppField name="active">{(field) => <field.CheckInput label={t('partner.active')} disabled={!canWrite} className="
                    col-span-2
                  " />}</form.AppField>
                )}
              </CardContent>
            </Card>
          ))}
        </FieldSet>
        {save.isError && <SaveFailure error={save.error} onReload={() => void reload()} />}
        {save.isSuccess && <Notice tone="success">{t('common.saved')}</Notice>}
        {canWrite && <form.SubmitButton className="justify-self-start">{t('common.save')}</form.SubmitButton>}
      </form.Frame>
    </form.AppForm>
  );
}
