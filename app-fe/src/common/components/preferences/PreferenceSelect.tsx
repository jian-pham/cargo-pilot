'use client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useHydrated } from '../useHydrated';

type Props<T extends string> = { label: string; testId: string; value: T; options: { value: T; label: string }[]; onChoose: (value: T) => void };

/** A choice that works at once, outside a form. In a form it is a SelectInput. */
export function PreferenceSelect<T extends string>({ label, testId, value, options, onChoose }: Props<T>) {
  return (
    <Select items={options} value={value} disabled={!useHydrated()} onValueChange={(next) => { if (next !== null) onChoose(next); }}>
      <SelectTrigger data-testid={testId} aria-label={label} className="min-w-32"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
