'use client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

type Props = {
  name: string; label: string;
  /** One without a value stands for all. */
  entries: readonly { value: string | null; label: string }[];
  /** '' for all. */
  value: string;
  className: string; onChange: (value: string) => void;
};

/** A filter beside the search box of a list. */
export const FilterSelect = ({ name, label, entries, value, className, onChange }: Props) => (
  <Select items={entries} value={value || null} onValueChange={(next: string | null) => onChange(next ?? '')}>
    <SelectTrigger data-testid={`filter-${name}`} aria-label={label} className={className}><SelectValue /></SelectTrigger>
    <SelectContent alignItemWithTrigger={false}>
      {entries.map((entry) => <SelectItem key={entry.value ?? ''} value={entry.value}>{entry.label}</SelectItem>)}
    </SelectContent>
  </Select>
);
