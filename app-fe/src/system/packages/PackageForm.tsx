'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { positive, required } from '@/common/form/validators';
import type { Program } from '../programs/types';
import { useSavePackage } from './hooks';
import type { Package } from './types';

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { record: Package | null; programs: Program[]; onSaved: (saved: Package) => void; onReload: () => void; onCancel?: () => void };

export function PackageForm({ record, programs, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(record);
  const save = useSavePackage(start);
  const nameOf = (code: string) => programs.find((program) => program.code === code)?.name ?? code;
  const form = useAppForm({
    defaultValues: { code: start?.code ?? '', name: start?.name ?? '', maxUsers: start?.maxUsers ?? null, programs: start?.programs ?? [] },
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync({ ...value, maxUsers: value.maxUsers ?? 0 })).data);
      } catch { /* shown below the fields */ }
    },
  });
  const confirm = () => {
    const taken = start?.tenants ? start.programs.filter((code) => !form.state.values.programs.includes(code)) : [];
    return taken.length ? { title: t('takeTitle'), text: t('takeText', { programs: taken.map(nameOf).join(', '), count: start?.tenants ?? 0 }), action: t('take'), danger: true } : undefined;
  };
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} confirm={confirm} className="grid gap-4">
        {start && start.tenants > 0 && <Notice tone="info">{t('reach', { count: start.tenants })}</Notice>}
        <form.Fields canWrite>
          <form.AppField name="code" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('code')} maxLength={30} upperCase disabled={!!start} />}</form.AppField>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="maxUsers" validators={{ onSubmit: positive }}>{(field) => <field.NumberInput label={t('maxUsers')} className="
            w-40
          " />}</form.AppField>
          <form.AppField name="programs">{(field) => <field.CheckListInput label={t('programs')} options={programs.filter(({ sold }) => sold).map(({ code, name }) => ({ value: code, label: name }))} />}</form.AppField>
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
