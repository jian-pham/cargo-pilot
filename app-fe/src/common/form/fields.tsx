'use client';
import type { ComponentProps } from 'react';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/common/ui/field';
import { Input } from '@/common/ui/input';
import { RadioGroup, RadioGroupItem } from '@/common/ui/radio-group';
import { Switch } from '@/common/ui/switch';
import { Textarea } from '@/common/ui/textarea';
import { type Common, Labelled, type Option, useLabelled } from './labelled';

type Own = 'name' | 'value' | 'onChange' | 'onBlur' | 'id';

export function TextInput({ label, className, upperCase = false, ...props }: Omit<ComponentProps<typeof Input>, Own> & Common & { upperCase?: boolean }) {
  const { field, error, control } = useLabelled<string>();
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Input {...control} name={field.name} value={field.state.value} onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(upperCase ? e.target.value.toUpperCase() : e.target.value)} {...props} />
    </Labelled>
  );
}

/** A whole number, or null while the box is empty. Anything that is no digit is not taken. */
export function NumberInput({ label, className, ...props }: Omit<ComponentProps<typeof Input>, Own | 'type'> & Common) {
  const { field, error, control } = useLabelled<number | null>();
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Input {...control} name={field.name} inputMode="numeric" autoComplete="off" maxLength={9} value={field.state.value ?? ''} onBlur={field.handleBlur}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '');
          field.handleChange(digits ? Number(digits) : null);
        }} {...props} />
    </Labelled>
  );
}

export function TextAreaInput({ label, className, ...props }: Omit<ComponentProps<typeof Textarea>, Own> & Common) {
  const { field, error, control } = useLabelled<string>();
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Textarea {...control} name={field.name} value={field.state.value} onBlur={field.handleBlur} onChange={(e) => field.handleChange(e.target.value)} {...props} />
    </Labelled>
  );
}

/** For two to four choices that should all be seen. */
export function RadioInput({ label, className, disabled, options }: Common & { options: Option[] }) {
  const { field, error, control } = useLabelled<string>();
  return (
    <FieldSet className={className} data-testid={control['data-testid']}>
      <FieldLegend variant="label">{label}</FieldLegend>
      <RadioGroup value={field.state.value} disabled={disabled} aria-describedby={control['aria-describedby']} onValueChange={(value: string) => field.handleChange(value)}>
        {options.map((option) => (
          <Field key={option.value} orientation="horizontal">
            <RadioGroupItem id={`${control.id}-${option.value}`} value={option.value} aria-invalid={control['aria-invalid']} />
            <FieldLabel htmlFor={`${control.id}-${option.value}`}>{option.label}</FieldLabel>
          </Field>
        ))}
      </RadioGroup>
      {error && <FieldError id={`${control.id}-error`}>{error}</FieldError>}
    </FieldSet>
  );
}

/** Base UI draws the box itself, so a disabled fieldset does not reach it: pass `disabled`. The same holds for all but the text fields. */
export function CheckInput({ label, disabled, className }: Common) {
  const { field, control } = useLabelled<boolean>();
  return (
    <Field orientation="horizontal" className={className}>
      <Checkbox {...control} disabled={disabled} checked={field.state.value} onCheckedChange={(checked) => field.handleChange(checked)} />
      <FieldLabel htmlFor={control.id}>{label}</FieldLabel>
    </Field>
  );
}

/** For a setting that acts at once. Inside a form that is saved with a button, use CheckInput. */
export function SwitchInput({ label, disabled, className }: Common) {
  const { field, control } = useLabelled<boolean>();
  return (
    <Field orientation="horizontal" className={className}>
      <Switch {...control} disabled={disabled} checked={field.state.value} onCheckedChange={(checked) => field.handleChange(checked)} />
      <FieldLabel htmlFor={control.id}>{label}</FieldLabel>
    </Field>
  );
}
