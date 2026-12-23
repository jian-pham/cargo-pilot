'use client';
import { createFormHook } from '@tanstack/react-form';
import { type ComponentProps, type ReactNode } from 'react';
import { Button } from '@/common/ui/button';
import { fieldContext, formContext, RefusalContext, useFormContext } from './context';
import { CheckInput, TextInput } from './fields';

/** The frame of every form: it submits through the form, and gives the fields the backend's last refusal. */
function Frame({ refusal, children, ...props }: Omit<ComponentProps<'form'>, 'onSubmit'> & { refusal?: unknown; children: ReactNode }) {
  const form = useFormContext();
  return (
    <RefusalContext value={refusal}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }} {...props}>{children}</form>
    </RefusalContext>
  );
}

function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => <Button type="submit" data-testid="action-submit" {...props} disabled={busy || props.disabled}>{children}</Button>}
    </form.Subscribe>
  );
}

/** Every form of the app is made with this. A new kind of input is added here, once. */
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextInput, CheckInput },
  formComponents: { Frame, SubmitButton },
});
