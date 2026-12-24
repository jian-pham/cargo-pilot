'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { positive, required } from '@/common/form/validators';
import { Card, CardContent } from '@/common/ui/card';
import { Page } from '../shell/Page';
import { useSystemRouter } from '../shell/navigation';
import { usePrograms } from '../programs/hooks';
import type { Program } from '../programs/types';
import { usePackage, useSavePackage } from './hooks';
import type { Package } from './types';

export function PackageForm({ id }: { id: string }) {
  const errorText = useErrorText();
  const { data, error } = usePackage(id);
  const programs = usePrograms();
  const failure = error ?? programs.error;
  if (failure) return <Notice tone="error">{errorText.message(failure)}</Notice>;
  if ((id !== 'new' && !data) || !programs.data) return <Loading />;
  return <Editor saved={data?.data ?? null} programs={programs.data.data} />;
}

const valuesOf = (saved: Package | null) =>
  ({ code: saved?.code ?? '', name: saved?.name ?? '', maxUsers: saved?.maxUsers ?? null, programs: saved?.programs ?? [] });

function Editor({ saved, programs }: { saved: Package | null; programs: Program[] }) {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const router = useSystemRouter();
  const save = useSavePackage(saved);
  /** The question about programs taken away. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ taken: string; answer: (yes: boolean) => void } | null>(null);
  const nameOf = (code: string) => programs.find((program) => program.code === code)?.name ?? code;
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const form = useAppForm({
    defaultValues: valuesOf(saved),
    onSubmit: async ({ value, formApi }) => {
      const taken = saved?.tenants ? saved.programs.filter((code) => !value.programs.includes(code)) : [];
      if (taken.length && !(await new Promise<boolean>((resolve) => setQuestion({ taken: taken.map(nameOf).join(', '), answer: resolve })))) return;
      try {
        const { data } = await save.mutateAsync({ ...value, maxUsers: value.maxUsers ?? 0 });
        if (formApi.state.values === value) formApi.reset(valuesOf(data));
        if (!saved) router.replace(`packages/${data.id}`);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <Page title={saved?.name ?? t('new')}>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid max-w-2xl gap-4">
          {saved && saved.tenants > 0 && <Notice tone="info">{t('reach', { count: saved.tenants })}</Notice>}
          <Card>
            <CardContent className="grid gap-4">
              <form.AppField name="code" validators={{ onSubmit: required }}>
                {(field) => <field.TextInput label={system('code')} maxLength={30} upperCase disabled={!!saved} />}
              </form.AppField>
              <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
              <form.AppField name="maxUsers" validators={{ onSubmit: positive }}>{(field) => <field.NumberInput label={t('maxUsers')} className="
                w-40
              " />}</form.AppField>
              <form.AppField name="programs">
                {(field) => <field.CheckListInput label={t('programs')} options={programs.map(({ code, name }) => ({ value: code, label: name }))} />}
              </form.AppField>
            </CardContent>
          </Card>
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          <div><form.SubmitButton>{common('save')}</form.SubmitButton></div>
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question !== null} title={t('takeTitle')} action={t('take')} onCancel={() => answer(false)} onConfirm={() => answer(true)}
        text={t('takeText', { programs: question?.taken ?? '', count: saved?.tenants ?? 0 })} />
    </Page>
  );
}
