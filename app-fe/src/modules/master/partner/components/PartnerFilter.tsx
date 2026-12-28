'use client';
import { useTranslations } from 'next-intl';
import { choiceName } from '@/common/settings/fields';
import type { Choice } from '@/common/settings/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

type Props = { groups: Choice[]; value: string; onChange: (group: string) => void };

/** Also by a group that is inactive, because partners may have it. */
export function PartnerFilter({ groups, value, onChange }: Props) {
  const t = useTranslations('partner');
  // One that an address names, and the company does not have, stays to be seen and taken away.
  const codes = [...new Set([...groups.map(({ code }) => code), ...(value ? [value] : [])])];
  const entries = [{ value: null, label: t('anyGroup') }, ...codes.map((code) => ({ value: code, label: choiceName(groups, code) }))];
  return (
    <Select items={entries} value={value || null} onValueChange={(next: string | null) => onChange(next ?? '')}>
      <SelectTrigger data-testid="filter-partnerGroup" aria-label={t('partnerGroup')} className="w-44"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {entries.map((entry) => <SelectItem key={entry.value ?? ''} value={entry.value}>{entry.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
