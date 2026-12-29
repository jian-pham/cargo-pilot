'use client';
import { type ReactNode, useId } from 'react';
import { ValueFailure } from '@/common/components/feedback/SaveFailure';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/common/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useSetOption } from '../hooks';
import { PlaceChoice } from './PlaceChoice';
import type { Option, OptionValue } from '../types';
import { useValueText } from '../useValueText';

const FOLLOW = 'follow';

type Props = {
  place: string; option: Option; label: string; help?: string;
  /** null while this place follows. */
  value: OptionValue | null;
  /** What it follows, and which value that is now. */
  follows: { text: string; value: OptionValue };
  disabled: boolean;
  /** For a narrow place: the choice stands below its name, and this below the choice. */
  below?: ReactNode;
};

/** One option at one place. The first entry is "no value of its own", so going back needs no other button. */
export function OptionChoice({ place, option, label, help, value, follows, disabled, below }: Props) {
  const id = useId();
  const { mutate, isPending, variables, error } = useSetOption(place, option.name);
  const text = useValueText();
  // Numbers and free texts get an input of their own with the first option that needs one.
  const choices = option.type === 'boolean' ? [true, false] : option.choices ?? [];
  const follow = { value: FOLLOW, label: `${follows.text} (${text(follows.value, option.type)})` };
  const items = [follow, ...choices.map((one) => ({ value: JSON.stringify(one), label: text(one, option.type) }))];
  const shown = isPending ? variables : value;
  const control = {
    id, 'data-testid': `option-${option.name}-${place}`, 'aria-invalid': error ? true as const : undefined,
    'aria-describedby': [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
  };
  return (
    <Field orientation={below ? 'vertical' : 'horizontal'} className={below ? undefined : 'flex-wrap'} data-invalid={error ? true : undefined}>
      {/* Without room for both, the choice goes below its text. */}
      <FieldContent className={below ? undefined : 'basis-64'}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
        {error && <ValueFailure id={`${id}-error`} error={error} />}
      </FieldContent>
      {option.type === 'country' || option.type === 'time-zone' ? (
        <PlaceChoice {...control} kind={option.type} value={shown === null ? FOLLOW : String(shown)} follow={follow} disabled={disabled || isPending}
          wide={below !== undefined} onChoose={(next) => mutate(next === FOLLOW ? null : next)} />
      ) : (
        <Select items={items} value={shown === null ? FOLLOW : JSON.stringify(shown)} disabled={disabled || isPending}
          onValueChange={(next) => mutate(next === FOLLOW || next === null ? null : JSON.parse(next) as OptionValue)}>
          <SelectTrigger {...control} className={below ? 'w-full' : 'w-52'}><SelectValue /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {below}
    </Field>
  );
}
