'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useAppForm } from '@/common/form';
import type { Option } from '@/common/form/labelled';
import { timeZoneOf } from '@/common/form/timeZones';
import type { FieldSettings } from '@/common/settings/fields';
import { countryOf, isOwn } from './code';
import { useSaveLocation } from './hooks';
import type { Location, LocationKind } from './types';

type Options = { location: Location | null; fields: FieldSettings; countries: Option[]; onSaved: (location: Location) => void };

/** The form of a location, and what its fields fill in for each other. */
export function useLocationForm({ location, fields, countries, onSaved }: Options) {
  const t = useTranslations('location');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(location);
  const save = useSaveLocation(start?.id ?? null);
  const [offeredZone] = useState(() => fields.initial('timeZone') || timeZoneOf(fields.initial('country')));
  /** The time zone that the form filled in itself, at first the one that the company offers. Another one was chosen, and stays. */
  const suggested = useRef(offeredZone);
  const form = useAppForm({
    defaultValues: {
      code: start?.code ?? '', name: start?.name ?? '', country: start?.country ?? fields.initial('country'), kinds: (start?.kinds ?? []) as string[],
      timeZone: start?.timeZone ?? offeredZone, active: start?.active ?? true,
    },
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync({ ...value, kinds: value.kinds as LocationKind[], version: start?.version ?? 0 })).data);
      } catch { /* shown below the fields */ }
    },
  });
  const suggestZone = (country: string) => {
    if (start || form.getFieldValue('timeZone') !== suggested.current) return;
    const zone = timeZoneOf(country, fields.initial('timeZone'));
    if (zone === suggested.current) return;
    suggested.current = zone;
    form.setFieldValue('timeZone', zone);
  };
  const followCode = (code: string) => {
    const country = countryOf(code, countries);
    if (country && country !== form.getFieldValue('country')) form.setFieldValue('country', country);
    // Rule 2: a place without a UN/LOCODE is inland.
    if (isOwn(code)) form.setFieldValue('kinds', ['INLAND']);
  };
  const confirm = () => (start && form.state.values.timeZone !== start.timeZone ? { title: t('zoneTitle'), text: t('zoneText'), action: t('zoneAction'), danger: true } : undefined);
  return { start, form, save, suggestZone, followCode, confirm };
}
