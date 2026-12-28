'use client';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { type State, STATES } from '../../shell/StateLabel';

/** Only the tenants of one state, or of any. */
export function StateFilter({ state, onChange }: { state: State | undefined; onChange: (state: State | null) => void }) {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const states = [{ value: null, label: t('anyState') }, ...STATES.map((value) => ({ value, label: system(value) }))];
  return (
    <Select items={states} value={state ?? null} onValueChange={onChange}>
      <SelectTrigger data-testid="filter-state" aria-label={system('state')} className="w-40"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {states.map(({ value, label }) => <SelectItem key={label} value={value}>{label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
