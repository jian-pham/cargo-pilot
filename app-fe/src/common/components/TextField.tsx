import type { ComponentProps } from 'react';
import { useId } from 'react';
import { Field, FieldError, FieldLabel } from '@/common/ui/field';
import { Input } from '@/common/ui/input';

/** A labelled input with its error. The error is tied to the input so a screen reader announces it. */
export function TextField({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
