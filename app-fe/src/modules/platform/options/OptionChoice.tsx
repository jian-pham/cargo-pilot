'use client';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from '@/common/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useSetOption } from './hooks';
import type { Option, OptionValue } from './types';

const FOLLOW = 'follow';

type Props = {
  place: string; option: Option; label: string; help?: string;
  /** null while this place follows. */
  value: OptionValue | null;
  /** What it follows, and which value that is now. */
  follows: { text: string; value: OptionValue };
  disabled: boolean;
};

/** One option at one place. The first entry is "no value of its own", so going back needs no other button. */
export function OptionChoice({ place, option, label, help, value, follows, disabled }: Props) {
  const t = useTranslations('option');
  const errorText = useErrorText();
  const id = useId();
  const { mutate, isPending, variables, error } = useSetOption(place, option.name);
  const nameOf = (one: OptionValue) => (typeof one === 'boolean' ? t(one ? 'yes' : 'no') : String(one));
  // Numbers and free texts get an input of their own with the first option that needs one.
  const choices = option.type === 'boolean' ? [true, false] : option.choices ?? [];
  const items = [{ value: FOLLOW, label: `${follows.text} (${nameOf(follows.value)})` }, ...choices.map((one) => ({ value: JSON.stringify(one), label: nameOf(one) }))];
  const shown = isPending ? variables : value;
  return (
    <Field orientation="horizontal" data-invalid={error ? true : undefined}>
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
        {error && <FieldError id={`${id}-error`}>{errorText.field(error, 'value') ?? errorText.message(error)}</FieldError>}
      </FieldContent>
      <Select items={items} value={shown === null ? FOLLOW : JSON.stringify(shown)} disabled={disabled || isPending}
        onValueChange={(next) => mutate(next === FOLLOW || next === null ? null : JSON.parse(next) as OptionValue)}>
        <SelectTrigger id={id} data-testid={`option-${option.name}-${place}`} aria-invalid={error ? true : undefined}
          aria-describedby={[help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined} className="w-52"><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );
}
