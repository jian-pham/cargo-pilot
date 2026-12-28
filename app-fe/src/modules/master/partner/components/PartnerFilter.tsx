'use client';
import { useTranslations } from 'next-intl';
import { choiceName } from '@/common/settings/fields';
import type { Choice } from '@/common/settings/types';
import { FilterSelect } from '../../components/FilterSelect';

type Props = { groups: Choice[]; value: string; onChange: (group: string) => void };

/** Also by a group that is inactive, because partners may have it. */
export function PartnerFilter({ groups, value, onChange }: Props) {
  const t = useTranslations('partner');
  // One that an address names, and the company does not have, stays to be seen and taken away.
  const codes = [...new Set([...groups.map(({ code }) => code), ...(value ? [value] : [])])];
  const entries = [{ value: null, label: t('anyGroup') }, ...codes.map((code) => ({ value: code, label: choiceName(groups, code) }))];
  return <FilterSelect name="partnerGroup" label={t('partnerGroup')} entries={entries} value={value} className="w-44" onChange={onChange} />;
}
