'use client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { toast } from '@/common/ui/sonner';
import { useAddAdministrator, useChangeAdministrator } from './hooks';
import type { Administrator, NewAdministrator } from './types';

/** A click beside it does not close it, so what was typed is not lost by accident. */
function FormDialog({ title, text, onClose, children }: { title: string; text: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open disablePointerDismissal onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function AddDialog({ onClose, onMade }: { onClose: () => void; onMade: (made: NewAdministrator) => void }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const add = useAddAdministrator();
  const form = useAppForm({
    defaultValues: { loginId: '', displayName: '' },
    onSubmit: async ({ value }) => {
      try {
        const { data } = await add.mutateAsync({ loginId: value.loginId.trim(), displayName: value.displayName });
        onMade(data);
        onClose();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <FormDialog title={t('new')} text={t('newText')} onClose={onClose}>
      <form.AppForm>
        <form.Frame refusal={add.error} className="grid gap-4">
          <form.AppField name="loginId" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('loginId')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          {add.isError && <Notice tone="error">{errorText.message(add.error)}</Notice>}
          <form.SubmitButton className="justify-self-end">{common('save')}</form.SubmitButton>
        </form.Frame>
      </form.AppForm>
    </FormDialog>
  );
}

export function EditDialog({ administrator, onClose }: { administrator: Administrator; onClose: () => void }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const save = useChangeAdministrator(administrator);
  const form = useAppForm({
    defaultValues: { displayName: administrator.displayName, active: administrator.active },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value);
        toast.success(common('saved'));
        onClose();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <FormDialog title={administrator.loginId} text={t('editText')} onClose={onClose}>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid gap-4">
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="active">{(field) => <field.CheckInput label={system('ACTIVE')} />}</form.AppField>
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          <form.SubmitButton className="justify-self-end">{common('save')}</form.SubmitButton>
        </form.Frame>
      </form.AppForm>
    </FormDialog>
  );
}
