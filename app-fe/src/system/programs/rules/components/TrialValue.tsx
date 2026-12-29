'use client';
import { useTranslations } from 'next-intl';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useFieldTexts } from '../../buttons/button-texts';
import type { RuleField } from '../../types';

type Props = { side: 'before' | 'now'; field: RuleField; value: string; onChange: (value: string) => void; onEnter: () => void };

/** One value to try a rule with, as the record has it now or had it before. */
export function TrialValue({ side, field: { name, values: fixed }, value, onChange, onEnter }: Props) {
  const t = useTranslations('programRules');
  const texts = useFieldTexts();
  const box = { 'aria-label': `${texts.field(name)}, ${t(`trial.${side}`)}`, 'data-testid': `trial-${side}-${name}` };
  if (fixed.length === 0) {
    // Enter would save the form around it.
    return <Input {...box} value={value} autoComplete="off" onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } }} />;
  }
  const items = fixed.map((one) => ({ value: one, label: texts.value(one) }));
  return (
    <Select items={items} value={value} onValueChange={(next) => { if (next) onChange(next); }}>
      <SelectTrigger {...box} className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>{items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}
