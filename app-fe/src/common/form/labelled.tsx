'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useContext, useId, useLayoutEffect, useRef } from 'react';
import { useErrorText } from '@/common/api/errors';
import { useOurName } from '@/common/settings/ScreenNames';
import { Field, FieldError, FieldLabel } from '@/common/ui/field';
import { fieldContext, RefusalContext, useFieldContext } from './context';

/** One entry of a list to choose from. `value` is what is saved. */
export type Option = { value: string; label: string };
export type Common = { label: string; className?: string; disabled?: boolean };

/** What an option found wrong: a key of `fieldErrors`, and what its text needs. */
export type FoundWrong = { code: 'atMost' | 'atLeast'; limit: string };
const isFound = (error: unknown): error is FoundWrong => typeof error === 'object' && error !== null && 'limit' in error;

/** Our own check first, then the backend's answer. A validator returns a key of `fieldErrors`. */
function useFieldError(name: string, errors: unknown[]): string | undefined {
  const t = useTranslations('fieldErrors');
  const refused = useErrorText().field(useContext(RefusalContext), name);
  const found = errors.find(isFound);
  if (found) return t(found.code, { limit: found.limit });
  const own = errors.find((error) => typeof error === 'string') as 'invalid' | undefined;
  return own ? t(t.has(own) ? own : 'invalid') : refused;
}

/** What every field shares: its value, its error, and the ids that tie label, control and error for a screen reader. */
export function useLabelled<T>() {
  const field = useFieldContext<T>();
  const id = useId();
  const error = useFieldError(field.name, field.state.meta.errors);
  const ourName = useOurName()(field.name);
  const control = {
    id,
    'data-testid': `field-${field.name}`,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  } as const;
  return { field, error, control, ourName };
}

/**
 * Text typed, or filled in by the browser, before the page had its scripts: the box holds it but the form does not know it,
 * and the next render would empty the box. Every box of text calls this with its id, its text and how it takes a new one.
 */
export function useEarlyText(id: string, text: string, take: (typed: string) => void) {
  const first = useRef({ text, take });
  useLayoutEffect(() => {
    const box = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    if (box && box.value !== first.current.text) first.current.take(box.value);
  }, [id]);
}

export function Labelled({ label, className, error, id, children }: { label: string; className?: string; error?: string; id: string; children: ReactNode }) {
  const ourName = useOurName();
  // Also drawn around something that is no field of a form.
  const field = useContext(fieldContext) as { name: string } | null;
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={id} title={ourName(field?.name)}>{label}</FieldLabel>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
