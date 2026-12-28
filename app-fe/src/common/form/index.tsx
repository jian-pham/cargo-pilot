'use client';
import { createFormHook } from '@tanstack/react-form';
import dynamic from 'next/dynamic';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type ComponentProps, createContext, type ReactNode, useContext, useId, useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { PanelButtons } from '@/common/components/PanelButtons';
import { type Question, type SaveQuestion, useSaveQuestion } from '@/common/components/saveQuestion';
import { useShortcuts } from '@/common/shortcuts';
import { useSetup } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { FieldSet } from '@/common/ui/field';
import { Skeleton } from '@/common/ui/skeleton';
import { fieldContext, formContext, RefusalContext, useFormContext } from './context';
import { useReportUnsaved } from '../navigation/unsaved';
import { CheckInput, CheckListInput, NumberInput, RadioInput, SwitchInput, TextAreaInput, TextInput } from './fields';
import { inSetup } from './SetupTarget';

function ReportUnsaved({ changed }: { changed: boolean }) {
  useReportUnsaved(changed);
  return null;
}

/** The form that a button sends, and how. In a side panel the button is drawn outside of it. */
const Sending = createContext<{ id?: string; send: () => void }>({ send: () => {} });

/** The shortcut that saves, where a form has a button to send it. */
function SubmitShortcut({ send }: { send: () => void }) {
  useShortcuts({ 'form.save': send });
  return null;
}

/**
 * The frame of every form: it submits through the form, gives the fields the backend's last refusal, and tells the tab
 * whether something is not saved. For that, a form that stays open after saving calls `form.reset` with what was saved.
 *
 * It asks before every save, once the fields are in order. `confirm` changes that question: a message, more of it, or a function that looks at
 * what is saved and gives one of these, or nothing for the usual question. False for a form that saves no record, such as signing in.
 */
function Frame({ refusal, confirm, children, ...props }: Omit<ComponentProps<'form'>, 'onSubmit'> & {
  refusal?: unknown; confirm?: false | SaveQuestion | (() => SaveQuestion | undefined); children: ReactNode;
}) {
  const form = useFormContext();
  const id = useId();
  const complete = useSaveQuestion();
  /** It stays for the text while its window closes. */
  const [asked, setAsked] = useState<Question & { open: boolean } | null>(null);
  const close = () => setAsked((now) => now && { ...now, open: false });
  async function send() {
    if (form.state.isSubmitting || asked?.open) return;
    if (confirm !== false) {
      await form.validateAllFields('submit');
      if (form.state.isFieldsValid) return setAsked({ ...complete(typeof confirm === 'function' ? confirm() : confirm), open: true });
    }
    await form.handleSubmit();
  }
  return (
    <Sending value={{ id, send: () => void send() }}><RefusalContext value={refusal}>
      <form id={id} noValidate onSubmit={(e) => { e.preventDefault(); void send(); }} {...props}>
        {children}
        <form.Subscribe selector={(state) => !state.isDefaultValue}>{(changed) => <ReportUnsaved changed={changed} />}</form.Subscribe>
      </form>
      {asked && <ConfirmDialog {...asked} onCancel={close} onConfirm={() => { close(); void form.handleSubmit(); }} />}
    </RefusalContext></Sending>
  );
}

function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const form = useFormContext();
  const { id, send } = useContext(Sending);
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => (
        <>
          <Button type="submit" form={id} data-testid="action-submit" {...props} disabled={busy || props.disabled}>{children}</Button>
          {!busy && !props.disabled && <SubmitShortcut send={send} />}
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

/** Save, and Cancel for a form that takes the place of something to read. Neither while the form is set up: no record is saved then. */
function Buttons({ canWrite, onCancel }: { canWrite: boolean; onCancel?: () => void }) {
  const t = useTranslations('common');
  if (useSetup()) return null;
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
const ChoiceInput = dynamic(() => import('./ChoiceInput').then((m) => m.ChoiceInput), { loading });
const TreeInput = dynamic(() => import('./TreeInput').then((m) => m.TreeInput), { loading });
const NamesInput = dynamic(() => import('./NamesInput').then((m) => m.NamesInput), { loading });
const DateInput = dynamic(() => import('./DateInput').then((m) => m.DateInput), { loading });

/** Every form of the app is made with this. A new kind of input is added here, once, with `inSetup` around it. `withFieldGroup` makes fields that several forms share. */
export const { useAppForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextInput: inSetup(TextInput), NumberInput: inSetup(NumberInput), TextAreaInput: inSetup(TextAreaInput), SelectInput: inSetup(SelectInput), ComboInput: inSetup(ComboInput),
    ChoiceInput: inSetup(ChoiceInput), TreeInput: inSetup(TreeInput), NamesInput: inSetup(NamesInput), DateInput: inSetup(DateInput), RadioInput: inSetup(RadioInput),
    CheckInput: inSetup(CheckInput), CheckListInput: inSetup(CheckListInput), SwitchInput: inSetup(SwitchInput),
  },
  formComponents: { Frame, SubmitButton, Fields, Buttons },
});
