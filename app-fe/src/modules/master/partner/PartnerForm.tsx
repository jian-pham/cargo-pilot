'use client';
import { useForm } from '@tanstack/react-form';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { Field } from '@/common/ui/field';
import { useErrorText } from '@/common/api/errors';
import { usePartner, useSavePartner } from './hooks';
import { useTabs } from '@/common/navigation/tabs';
import type { Partner } from './types';

const FIELDS = ['code', 'name', 'taxId', 'address', 'email'] as const;
const LIMITS = { code: 20, name: 200, taxId: 30, address: 500, email: 200 };
const required = z.string().trim().min(1);

export function PartnerForm({ id, tabKey, canWrite }: { id: string; tabKey: string; canWrite: boolean }) {
  const t = useTranslations();
  const isNew = id === 'new';
  const errorText = useErrorText();
  const { data, error } = usePartner(id);
  if (error) return <p role="alert" className="text-destructive">{errorText.message(error)}</p>;
  if (!isNew && !data) return <p className="text-muted-foreground">{t('common.loading')}</p>;
  return <Editor partner={data?.data ?? null} tabKey={tabKey} canWrite={canWrite} />;
}

function Editor({ partner, tabKey, canWrite }: { partner: Partner | null; tabKey: string; canWrite: boolean }) {
  const t = useTranslations();
  const nav = useNavigate();
  const [saved, setSaved] = useState(partner);
  const title = saved?.code ?? t('partner.newTitle');

  const rename = (change: { title: string; path?: string }) => {
    const { tabs, set } = useTabs.getState();
    set(tabs.map((tab) => (tab.key === tabKey ? { ...tab, ...change } : tab)));
  };
  useEffect(() => {
    if (useTabs.getState().tabs.some((tab) => tab.key === tabKey && tab.title !== title)) rename({ title });
  });

  const errorText = useErrorText();
  const save = useSavePartner(saved?.id ?? null);
  const onSaved = (record: Partner) => {
    if (!saved) {
      const path = tabName('PARTNER', record.id);
      // The tab keeps its key, so the form is not mounted again when its address changes.
      rename({ title: record.code, path });
      nav.replace(path);
    }
    setSaved(record);
  };

  const form = useForm({
    defaultValues: {
      code: partner?.code ?? '', name: partner?.name ?? '', taxId: partner?.taxId ?? '',
      address: partner?.address ?? '', email: partner?.email ?? '', active: partner?.active ?? true,
    },
    onSubmit: ({ value }) =>
      save.mutateAsync({ ...value, taxId: value.taxId || null, address: value.address || null, email: value.email || null, version: saved?.version ?? 0 },
        { onSuccess: (answer) => onSaved(answer.data) }).catch(() => {}),
  });

  return (
    <form className="grid max-w-xl gap-4" noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }}>
      <h1 className="text-xl font-semibold">{title}</h1>
      <fieldset disabled={!canWrite} className="grid gap-4">
        {FIELDS.map((name) => (
          <form.Field key={name} name={name}
            validators={name === 'code' || name === 'name' ? { onSubmit: ({ value }) => (required.safeParse(value).success ? undefined : 'required') } : undefined}>
            {(field) => (
              <Field label={t(`partner.${name}`)} name={name} maxLength={LIMITS[name]} value={field.state.value} onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(name === 'code' ? e.target.value.toUpperCase() : e.target.value)}
                error={field.state.meta.errors.length ? t('common.required') : errorText.field(save.error, name)} />
            )}
          </form.Field>
        ))}
        <form.Field name="active">
          {(field) => (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
              {t('partner.active')}
            </label>
          )}
        </form.Field>
      </fieldset>
      {save.isError && <p role="alert" className="text-destructive">{errorText.message(save.error)}</p>}
      {save.isSuccess && <p role="status">{t('common.saved')}</p>}
      {canWrite && <Button type="submit" className="justify-self-start" disabled={save.isPending}>{t('common.save')}</Button>}
    </form>
  );
}
