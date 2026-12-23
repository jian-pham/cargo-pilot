'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useContext, useId } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Field, FieldError, FieldLabel } from '@/common/ui/field';
import { RefusalContext, useFieldContext } from './context';

/** One entry of a list to choose from. `value` is what is saved. */
export type Option = { value: string; label: string };
export type Common = { label: string; className?: string; disabled?: boolean };

/** Our own check first, then the backend's answer. A validator returns a key of `fieldErrors`. */
function useFieldError(name: string, errors: unknown[]): string | undefined {
  const t = useTranslations('fieldErrors');
  const refused = useErrorText().field(useContext(RefusalContext), name);
  const own = errors.find((error) => typeof error === 'string') as 'invalid' | undefined;
  return own ? t(t.has(own) ? own : 'invalid') : refused;
}

/** What every field shares: its value, its error, and the ids that tie label, control and error for a screen reader. */
export function useLabelled<T>() {
  const field = useFieldContext<T>();
  const id = useId();
  const error = useFieldError(field.name, field.state.meta.errors);
  const control = {
    id,
    'data-testid': `field-${field.name}`,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  } as const;
  return { field, error, control };
}

export function Labelled({ label, className, error, id, children }: { label: string; className?: string; error?: string; id: string; children: ReactNode }) {
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
