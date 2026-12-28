'use client';
import { useId } from 'react';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/common/ui/field';
import { Switch } from '@/common/ui/switch';

export function Toggle({ testId, label, help, checked, disabled, onChange }: { testId: string; label: string; help: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal">
      <FieldContent><FieldLabel htmlFor={id}>{label}</FieldLabel><FieldDescription id={`${id}-help`}>{help}</FieldDescription></FieldContent>
      <Switch id={id} data-testid={testId} aria-describedby={`${id}-help`} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </Field>
  );
}
