'use client';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/common/ui/field';
import { RadioGroup, RadioGroupItem } from '@/common/ui/radio-group';
import { Switch } from '@/common/ui/switch';
import { type Common, type Option, useLabelled } from './labelled';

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
