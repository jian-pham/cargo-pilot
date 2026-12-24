'use client';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { timeZoneOptions } from '@/common/form/timeZones';
import { required } from '@/common/form/validators';
import { Clock } from '@/common/components/Clock';
import { useSaveOffice } from './hooks';
import type { Office } from './types';

type Props = { office: Office | null; canWrite: boolean; onSaved: (office: Office) => void; onCancel?: () => void };

export function OfficeForm({ office, canWrite, onSaved, onCancel }: Props) {
  const t = useTranslations('office');
  const common = useTranslations('common');
  const errorText = useErrorText();
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(office);
  const save = useSaveOffice(start);
  /** The question about another time zone. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const zones = useMemo(() => timeZoneOptions(), []);
  const form = useAppForm({
    defaultValues: { code: start?.code ?? '', name: start?.name ?? '', timeZone: start?.timeZone ?? '', active: start?.active ?? true },
    onSubmit: async ({ value }) => {
      if (start && value.timeZone !== start.timeZone && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        onSaved((await save.mutateAsync(value)).data);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid gap-4">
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
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          <form.Buttons canWrite={canWrite} onCancel={onCancel} />
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question !== null} title={t('zoneTitle')} text={t('zoneText')} action={t('zoneAction')} onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </>
  );
}
