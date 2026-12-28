'use client';
import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/common/ui/field';
import { Input } from '@/common/ui/input';
import { RadioGroup, RadioGroupItem } from '@/common/ui/radio-group';
import { Switch } from '@/common/ui/switch';
import { Textarea } from '@/common/ui/textarea';
import { type Common, Labelled, type Option, useEarlyText, useLabelled } from './labelled';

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

/** For two to four choices that should all be seen. */
export function RadioInput({ label, className, disabled, options }: Common & { options: Option[] }) {
  const { field, error, control, ourName } = useLabelled<string>();
  return (
    <FieldSet className={className} data-testid={control['data-testid']}>
      <FieldLegend variant="label" title={ourName}>{label}</FieldLegend>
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

/** A box or a switch beside its label, with what was refused below both. */
function Beside({ label, className, error, id, ourName, children }: { label: string; className?: string; error?: string; id: string; ourName?: string; children: ReactNode }) {
  return (
    <div className={cn('grid gap-2', className)}>
      <Field orientation="horizontal" data-invalid={error ? true : undefined}>
        {children}
        <FieldLabel htmlFor={id} title={ourName}>{label}</FieldLabel>
      </Field>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

/** Base UI draws the box itself, so a disabled fieldset does not reach it: pass `disabled`. The same holds for all but the text fields. */
export function CheckInput({ label, disabled, className }: Common) {
  const { field, error, control, ourName } = useLabelled<boolean>();
  return (
    <Beside label={label} className={className} error={error} id={control.id} ourName={ourName}>
      <Checkbox {...control} disabled={disabled} checked={field.state.value} onCheckedChange={(checked) => field.handleChange(checked)} />
    </Beside>
  );
}

/** Several to tick out of a short list. The value holds those ticked, in the order of `options`; one that is not in the list is kept. */
export function CheckListInput({ label, className, disabled, options }: Common & { options: Option[] }) {
  const { field, error, control, ourName } = useLabelled<string[]>();
  const chosen = field.state.value;
  const change = (value: string, checked: boolean) => field.handleChange([
    ...chosen.filter((code) => !options.some((option) => option.value === code)),
    ...options.map((option) => option.value).filter((code) => (code === value ? checked : chosen.includes(code))),
  ]);
  return (
    <FieldSet className={className} data-testid={control['data-testid']} aria-describedby={control['aria-describedby']}>
      <FieldLegend variant="label" title={ourName}>{label}</FieldLegend>
      <div data-slot="checkbox-group" className="grid gap-2 @md:grid-cols-2">
        {options.map((option) => (
          <Field key={option.value} orientation="horizontal">
            <Checkbox id={`${control.id}-${option.value}`} data-testid={`${control['data-testid']}-${option.value}`} disabled={disabled}
              checked={chosen.includes(option.value)} onCheckedChange={(checked) => change(option.value, checked)} />
            <FieldLabel htmlFor={`${control.id}-${option.value}`}>{option.label}</FieldLabel>
          </Field>
        ))}
      </div>
      {error && <FieldError id={`${control.id}-error`}>{error}</FieldError>}
    </FieldSet>
  );
}

/** For a setting that acts at once. Inside a form that is saved with a button, use CheckInput. */
export function SwitchInput({ label, disabled, className }: Common) {
  const { field, error, control, ourName } = useLabelled<boolean>();
  return (
    <Beside label={label} className={className} error={error} id={control.id} ourName={ourName}>
      <Switch {...control} disabled={disabled} checked={field.state.value} onCheckedChange={(checked) => field.handleChange(checked)} />
    </Beside>
  );
}
