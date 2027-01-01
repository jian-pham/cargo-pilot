'use client';
import { type ComponentProps, createContext, type ReactNode, useContext, useId, useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { type Question, type SaveQuestion, useSaveQuestion } from '@/common/components/feedback/saveQuestion';
import { useOptChecks } from '@/common/logic/useOptChecks';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { RefusalContext, useFormContext } from '../context';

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
export function Frame({ refusal, confirm, prepare, children, ...props }: Omit<ComponentProps<'form'>, 'onSubmit'> & {
  refusal?: unknown; confirm?: false | SaveQuestion | (() => SaveQuestion | undefined); /** Changes what was typed before it is checked and asked about. */ prepare?: () => void; children: ReactNode;
}) {
  const form = useFormContext();
  const id = useId();
  const complete = useSaveQuestion();
  const findWrong = useOptChecks(form);
  /** It stays for the text while its window closes. */
  const [asked, setAsked] = useState<Question & { open: boolean } | null>(null);
  const close = () => setAsked((now) => now && { ...now, open: false });
  async function send() {
    if (form.state.isSubmitting || asked?.open) return;
    prepare?.();
    if (confirm !== false) {
      await form.validateAllFields('submit');
      // Both, so that all that is wrong is said at once.
      if (!findWrong() && form.state.isFieldsValid) return setAsked({ ...complete(typeof confirm === 'function' ? confirm() : confirm), open: true });
      // Not `handleSubmit`: it checks again from the second time on, without the options, and would save.
      return form.options.onSubmitInvalid?.({ value: form.state.values, formApi: form, meta: undefined as never });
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

export function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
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
