'use client';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useContext, useId } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldLabel } from '@/common/ui/field';
import { TextField } from '../components/TextField';
import { RefusalContext, useFieldContext } from './context';

/** Our own check first, then the backend's answer. A validator returns a key of `fieldErrors`. */
function useFieldError(name: string, errors: unknown[]): string | undefined {
  const t = useTranslations('fieldErrors');
  const refused = useErrorText().field(useContext(RefusalContext), name);
  const own = errors.find((error) => typeof error === 'string') as 'invalid' | undefined;
  return own ? t(t.has(own) ? own : 'invalid') : refused;
}

type TextInputProps = Omit<ComponentProps<typeof TextField>, 'name' | 'value' | 'error' | 'onChange' | 'onBlur'> & { upperCase?: boolean };

export function TextInput({ upperCase = false, ...props }: TextInputProps) {
  const field = useFieldContext<string>();
  return (
    <TextField data-testid={`field-${field.name}`} name={field.name} value={field.state.value} error={useFieldError(field.name, field.state.meta.errors)}
      onBlur={field.handleBlur} onChange={(e) => field.handleChange(upperCase ? e.target.value.toUpperCase() : e.target.value)} {...props} />
  );
}

/** Base UI draws the box itself, so a disabled fieldset does not reach it: pass `disabled`. */
export function CheckInput({ label, disabled, className }: { label: string; disabled?: boolean; className?: string }) {
  const field = useFieldContext<boolean>();
  const id = useId();
  return (
    <Field orientation="horizontal" className={className}>
      <Checkbox id={id} data-testid={`field-${field.name}`} disabled={disabled} checked={field.state.value} onCheckedChange={(checked) => field.handleChange(checked)} />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  );
}
