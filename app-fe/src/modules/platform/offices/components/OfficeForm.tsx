'use client';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { timeZoneOptions } from '@/common/form/timeZones';
import { required } from '@/common/form/validators';
import { Clock } from '@/common/components/Clock';
import { useSaveOffice } from '../hooks';
import type { Office } from '../types';

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { office: Office | null; canWrite: boolean; onSaved: (office: Office) => void; onReload?: () => void; onCancel?: () => void };

export function OfficeForm({ office, canWrite, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('office');
  const common = useTranslations('common');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(office);
  const save = useSaveOffice(start);
  const zones = useMemo(() => timeZoneOptions(), []);
  const form = useAppForm({
    defaultValues: { code: start?.code ?? '', name: start?.name ?? '', timeZone: start?.timeZone ?? '', active: start?.active ?? true },
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync(value)).data);
      } catch { /* shown below the fields */ }
    },
  });
  const confirm = () => (start && form.state.values.timeZone !== start.timeZone ? { title: t('zoneTitle'), text: t('zoneText'), action: t('zoneAction'), danger: true } : undefined);
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} confirm={confirm} className="grid gap-4">
        {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
        <form.Fields canWrite={canWrite}>
          <form.AppField name="code" validators={{ onSubmit: required }}>
            {(field) => <field.TextInput label={t('code')} maxLength={20} upperCase disabled={!!start} />}
          </form.AppField>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('name')} maxLength={100} />}</form.AppField>
          <form.AppField name="timeZone" validators={{ onSubmit: required }}>
            {(field) => <field.ComboInput label={t('timeZone')} options={zones} disabled={!canWrite} />}
          </form.AppField>
          <form.Subscribe selector={(state) => state.values.timeZone}>{(zone) => zone && <Clock zone={zone} />}</form.Subscribe>
          {start && <form.AppField name="active">{(field) => <field.CheckInput label={t('active')} disabled={!canWrite} />}</form.AppField>}
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite={canWrite} onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
