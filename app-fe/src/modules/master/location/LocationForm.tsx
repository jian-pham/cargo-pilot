'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Clock } from '@/common/components/Clock';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { usePlaces } from '@/common/form/places';
import { onlyTimeZoneOf } from '@/common/form/timeZones';
import { required, someChosen } from '@/common/form/validators';
import { countryOf, isOwn, locationCode } from './code';
import { useSaveLocation } from './hooks';
import { KINDS, type Location, type LocationKind } from './types';

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { location: Location | null; canWrite: boolean; onSaved: (location: Location) => void; onReload: () => void; onCancel?: () => void };

export function LocationForm({ location, canWrite, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('location');
  const common = useTranslations('common');
  const { countries, timeZones } = usePlaces();
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(location);
  const save = useSaveLocation(start?.id ?? null);
  /** The question about another time zone. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  /** The time zone that the form filled in itself. Another one was chosen, and stays. */
  const suggested = useRef('');
  const form = useAppForm({
    defaultValues: {
      code: start?.code ?? '', name: start?.name ?? '', country: start?.country ?? '', kinds: (start?.kinds ?? []) as string[],
      timeZone: start?.timeZone ?? '', active: start?.active ?? true,
    },
    onSubmit: async ({ value }) => {
      if (start && value.timeZone !== start.timeZone && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        onSaved((await save.mutateAsync({ ...value, kinds: value.kinds as LocationKind[], version: start?.version ?? 0 })).data);
      } catch { /* shown below the fields */ }
    },
  });
  const suggestZone = (country: string) => {
    if (start || form.getFieldValue('timeZone') !== suggested.current) return;
    const zone = onlyTimeZoneOf(country);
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
  return (
    <>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid gap-4">
          {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
          <form.Fields canWrite={canWrite}>
            <form.AppField name="code" validators={{ onSubmit: locationCode }} listeners={{ onChange: ({ value }) => followCode(value) }}>
              {(field) => <field.TextInput label={t('code')} maxLength={10} upperCase disabled={!!start} />}
            </form.AppField>
            {!start && <p className="text-muted-foreground">{t('codeHelp')}</p>}
            <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('name')} maxLength={100} />}</form.AppField>
            <form.Subscribe selector={(state) => state.values.code}>
              {(code) => (
                <>
                  <form.AppField name="country" validators={{ onSubmit: required }} listeners={{ onChange: ({ value }) => suggestZone(value) }}>
                    {(field) => <field.ComboInput label={t('country')} options={countries} disabled={!canWrite || countryOf(code, countries) !== null} />}
                  </form.AppField>
                  <form.AppField name="kinds" validators={{ onSubmit: someChosen }}>
                    {(field) => (
                      <field.CheckListInput label={t('kinds')} disabled={!canWrite}
                        options={KINDS.filter((kind) => kind === 'INLAND' || !isOwn(code)).map((kind) => ({ value: kind, label: t(`kindNames.${kind}`) }))} />
                    )}
                  </form.AppField>
                </>
              )}
            </form.Subscribe>
            <form.AppField name="timeZone" validators={{ onSubmit: required }}>
              {(field) => <field.ComboInput label={t('timeZone')} options={timeZones} disabled={!canWrite} />}
            </form.AppField>
            <form.Subscribe selector={(state) => state.values.timeZone}>{(zone) => zone && <Clock zone={zone} />}</form.Subscribe>
            {start && <form.AppField name="active">{(field) => <field.CheckInput label={t('active')} disabled={!canWrite} />}</form.AppField>}
          </form.Fields>
          {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
          <form.Buttons canWrite={canWrite} onCancel={onCancel} />
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question !== null} title={t('zoneTitle')} text={t('zoneText')} action={t('zoneAction')} onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </>
  );
}
