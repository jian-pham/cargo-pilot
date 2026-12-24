'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { toast } from '@/common/ui/sonner';
import { useSaveProgram } from './hooks';
import type { Program } from './types';

export function ProgramDialog({ program, onClose }: { program: Program; onClose: () => void }) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const save = useSaveProgram();
  /** The question about turning it off. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const form = useAppForm({
    defaultValues: { nameEn: program.nameEn, nameVi: program.nameVi, active: program.active },
    onSubmit: async ({ value }) => {
      if (program.active && !value.active && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        await save.mutateAsync({ code: program.code, version: program.version, ...value });
        toast.success(common('saved'));
        onClose();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <>
      <Dialog open disablePointerDismissal onOpenChange={(next) => { if (!next) onClose(); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{program.code}</DialogTitle><DialogDescription>{t('editText')}</DialogDescription></DialogHeader>
          <form.AppForm>
            <form.Frame refusal={save.error} className="grid gap-4">
              <form.AppField name="nameEn" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameEn')} maxLength={100} />}</form.AppField>
              <form.AppField name="nameVi" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('nameVi')} maxLength={100} />}</form.AppField>
              <form.AppField name="active">{(field) => <field.CheckInput label={t('isOn')} disabled={program.fixed} />}</form.AppField>
              {program.fixed && <p className="text-muted-foreground">{t('fixed')}</p>}
              {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
              <form.SubmitButton className="justify-self-end">{common('save')}</form.SubmitButton>
            </form.Frame>
          </form.AppForm>
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={question !== null} title={t('offTitle', { name: program.name })} text={t('offText', { count: program.packages })} action={t('turnOff')}
        onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </>
  );
}
