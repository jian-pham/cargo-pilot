'use client';
import { createFormHook } from '@tanstack/react-form';
import dynamic from 'next/dynamic';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type ComponentProps, createContext, type ReactNode, useContext, useId } from 'react';
import { PanelButtons } from '@/common/components/PanelButtons';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { FieldSet } from '@/common/ui/field';
import { Skeleton } from '@/common/ui/skeleton';
import { fieldContext, formContext, RefusalContext, useFormContext } from './context';
import { useReportUnsaved } from '../navigation/unsaved';
import { CheckInput, CheckListInput, NumberInput, RadioInput, SwitchInput, TextAreaInput, TextInput } from './fields';

function ReportUnsaved({ changed }: { changed: boolean }) {
  useReportUnsaved(changed);
  return null;
}

/** The form that a button sends. In a side panel the button is drawn outside of it. */
const FormId = createContext<string | undefined>(undefined);

/** The shortcut that saves, where a form has a button to send it. */
function SubmitShortcut({ send }: { send: () => void }) {
  useShortcuts({ 'form.save': send });
  return null;
}

/**
 * The frame of every form: it submits through the form, gives the fields the backend's last refusal, and tells the tab
 * whether something is not saved. For that, a form that stays open after saving calls `form.reset` with what was saved.
 */
function Frame({ refusal, children, ...props }: Omit<ComponentProps<'form'>, 'onSubmit'> & { refusal?: unknown; children: ReactNode }) {
  const form = useFormContext();
  const id = useId();
  return (
    <FormId value={id}><RefusalContext value={refusal}>
      <form id={id} noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }} {...props}>
        {children}
        <form.Subscribe selector={(state) => !state.isDefaultValue}>{(changed) => <ReportUnsaved changed={changed} />}</form.Subscribe>
      </form>
    </RefusalContext></FormId>
  );
}

function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const form = useFormContext();
  const id = useContext(FormId);
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => (
        <>
          <Button type="submit" form={id} data-testid="action-submit" {...props} disabled={busy || props.disabled}>{children}</Button>
          {!busy && !props.disabled && <SubmitShortcut send={() => void form.handleSubmit()} />}
        </>
      )}
    </form.Subscribe>
  );
}

/** The fields of a record. They rest while they are being saved: what is typed then would be lost when the form closes. */
function Fields({ canWrite, className, children }: { canWrite: boolean; className?: string; children: ReactNode }) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => <FieldSet disabled={busy || !canWrite} className={cn('min-w-0', className)}>{children}</FieldSet>}
    </form.Subscribe>
  );
}

/** Save, and Cancel for a form that takes the place of something to read. */
function Buttons({ canWrite, onCancel }: { canWrite: boolean; onCancel?: () => void }) {
  const t = useTranslations('common');
  return (
    <PanelButtons>
      {onCancel && <Button variant="outline" data-testid="action-cancel-edit" onClick={onCancel}>{t('cancel')}</Button>}
      {canWrite && <SubmitButton>{t('save')}</SubmitButton>}
    </PanelButtons>
  );
}

// Fetched when a form draws one: together about 85 KB that most pages do not need. The box keeps the place of the field.
const loading = () => <Skeleton className="h-13" />;
const SelectInput = dynamic(() => import('./SelectInput').then((m) => m.SelectInput), { loading });
const ComboInput = dynamic(() => import('./ComboInput').then((m) => m.ComboInput), { loading });
const TreeInput = dynamic(() => import('./TreeInput').then((m) => m.TreeInput), { loading });
const NamesInput = dynamic(() => import('./NamesInput').then((m) => m.NamesInput), { loading });
const DateInput = dynamic(() => import('./DateInput').then((m) => m.DateInput), { loading });

/** Every form of the app is made with this. A new kind of input is added here, once. `withFieldGroup` makes fields that several forms share. */
export const { useAppForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextInput, NumberInput, TextAreaInput, SelectInput, ComboInput, TreeInput, NamesInput, DateInput, RadioInput, CheckInput, CheckListInput, SwitchInput },
  formComponents: { Frame, SubmitButton, Fields, Buttons },
});
