'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveProgram } from './hooks';
import type { Program } from './types';

type Props = { program: Program; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function ProgramForm({ program, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('programs');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(program);
  const save = useSaveProgram();
  /** The question about turning it off. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const form = useAppForm({
    defaultValues: { nameEn: start.nameEn, nameVi: start.nameVi, active: start.active },
    onSubmit: async ({ value }) => {
      if (start.active && !value.active && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        await save.mutateAsync({ code: start.code, version: start.version, ...value });
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <Notice tone="info">{t('editText')}</Notice>
        <form.Fields canWrite>
          <form.AppField name="nameEn" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameEn')} maxLength={100} />}</form.AppField>
          <form.AppField name="nameVi" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameVi')} maxLength={100} />}</form.AppField>
          <form.AppField name="active">{(field) => <field.CheckInput label={t('isOn')} disabled={start.fixed} />}</form.AppField>
        </form.Fields>
        {start.fixed && <p className="text-muted-foreground">{t('fixed')}</p>}
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
      <ConfirmDialog open={question !== null} title={t('offTitle', { name: start.name })} text={start.sold ? t('offText', { count: start.packages }) : t('offEveryText')} action={t('turnOff')}
        onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </form.AppForm>
  );
}
