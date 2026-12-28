'use client';
import { Labelled } from '@/common/form/labelled';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

type Props = { label: string; testId: string; value: string; options: { value: string; label: string }[]; error?: string; onChange: (value: string) => void };

/** A select whose value is not one field of the form. */
export function Chosen({ label, testId, value, options, error, onChange }: Props) {
  return (
    <Labelled label={label} error={error} id={testId}>
      <Select items={options} value={value} onValueChange={(next) => { if (next) onChange(next); }}>
        <SelectTrigger id={testId} data-testid={testId} className="w-full" aria-invalid={error ? true : undefined}><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>{options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
      </Select>
    </Labelled>
  );
}
