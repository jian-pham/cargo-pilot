'use client';
import type { ComponentProps } from 'react';
import { Input } from '@/common/ui/input';
import { Textarea } from '@/common/ui/textarea';
import { type Common, Labelled, useEarlyText, useLabelled } from '../labelled';

type Own = 'name' | 'value' | 'onChange' | 'onBlur' | 'id';

export function TextInput({ label, className, upperCase = false, ...props }: Omit<ComponentProps<typeof Input>, Own> & Common & { upperCase?: boolean }) {
  const { field, error, control } = useLabelled<string>();
  const take = (text: string) => field.handleChange(upperCase ? text.toUpperCase() : text);
  useEarlyText(control.id, field.state.value, take);
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Input {...control} name={field.name} value={field.state.value} onBlur={field.handleBlur} onChange={(e) => take(e.target.value)} {...props} />
    </Labelled>
  );
}

/** A whole number, or null while the box is empty. Anything that is no digit is not taken. */
export function NumberInput({ label, className, ...props }: Omit<ComponentProps<typeof Input>, Own | 'type'> & Common) {
  const { field, error, control } = useLabelled<number | null>();
  const text = String(field.state.value ?? '');
  const take = (typed: string) => {
    const digits = typed.replace(/\D/g, '');
    field.handleChange(digits ? Number(digits) : null);
  };
  useEarlyText(control.id, text, take);
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Input {...control} name={field.name} inputMode="numeric" autoComplete="off" maxLength={9} value={text} onBlur={field.handleBlur}
        onChange={(e) => take(e.target.value)} {...props} />
    </Labelled>
  );
}

export function TextAreaInput({ label, className, ...props }: Omit<ComponentProps<typeof Textarea>, Own> & Common) {
  const { field, error, control } = useLabelled<string>();
  useEarlyText(control.id, field.state.value, field.handleChange);
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Textarea {...control} name={field.name} value={field.state.value} onBlur={field.handleBlur} onChange={(e) => field.handleChange(e.target.value)} {...props} />
    </Labelled>
  );
}
