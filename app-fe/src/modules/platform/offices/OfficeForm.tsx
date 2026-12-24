'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { StatusLabel } from '@/common/components/StatusLabel';
import { useAppForm } from '@/common/form';
import { timeZoneOptions } from '@/common/form/timeZones';
import { required } from '@/common/form/validators';
import { parseNth } from '@/common/navigation/address';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { Card, CardContent } from '@/common/ui/card';
import { FieldSet } from '@/common/ui/field';
import { useOffice, useSaveOffice } from './hooks';
import type { Office } from './types';

const valuesOf = (office: Office | null) =>
  ({ code: office?.code ?? '', name: office?.name ?? '', timeZone: office?.timeZone ?? '', active: office?.active ?? true });

export function OfficeForm({ id, search, tabKey, can }: ScreenProps) {
  const errorText = useErrorText();
  const { data, error } = useOffice(id);
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  if (id !== 'new' && !data) return <Loading />;
  return <Editor office={data?.data ?? null} nth={parseNth(search)} tabKey={tabKey} canWrite={can('office:write')} />;
}

function Editor({ office, nth, tabKey, canWrite }: { office: Office | null; nth: number; tabKey: string; canWrite: boolean }) {
  const t = useTranslations('office');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const [saved, setSaved] = useState(office);
  const title = saved?.code ?? t('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const becomes = useRecordTab('ADM_ORG_OFC', tabKey, title);
  const save = useSaveOffice(saved);
  /** The question about another time zone. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const zones = useMemo(() => timeZoneOptions(), []);
  const form = useAppForm({
    defaultValues: valuesOf(saved),
    onSubmit: async ({ value, formApi }) => {
      if (saved && value.timeZone !== saved.timeZone && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        const { data } = await save.mutateAsync(value);
        // What was typed while the answer was on its way stays, and stays unsaved.
        if (formApi.state.values === value) formApi.reset(valuesOf(data));
        if (!saved) becomes(data.id, data.code);
        setSaved(data);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid max-w-3xl gap-4">
          <header>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold">{title}</h1>
              {saved && <StatusLabel tone={saved.active ? 'success' : 'neutral'}>{t(saved.active ? 'active' : 'inactive')}</StatusLabel>}
            </div>
            {saved && <p className="mt-1 text-muted-foreground">{saved.name} · {t('users', { count: saved.activeUsers })}</p>}
          </header>
          {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
          <FieldSet disabled={!canWrite} className="min-w-0">
            <Card>
              <CardContent className="grid grid-cols-2 items-start gap-4">
                <form.AppField name="code" validators={{ onSubmit: required }}>
                  {(field) => <field.TextInput label={t('code')} maxLength={20} upperCase disabled={!!saved} />}
                </form.AppField>
                <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('name')} maxLength={100} />}</form.AppField>
                <form.AppField name="timeZone" validators={{ onSubmit: required }}>
                  {(field) => <field.ComboInput label={t('timeZone')} options={zones} disabled={!canWrite} />}
                </form.AppField>
                <form.Subscribe selector={(state) => state.values.timeZone}>{(zone) => zone && <Clock zone={zone} />}</form.Subscribe>
                {saved && <form.AppField name="active">{(field) => <field.CheckInput label={t('active')} disabled={!canWrite} className="
                  col-span-2
                " />}</form.AppField>}
              </CardContent>
            </Card>
          </FieldSet>
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          {canWrite && <form.SubmitButton className="justify-self-start">{common('save')}</form.SubmitButton>}
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question !== null} title={t('zoneTitle')} text={t('zoneText')} action={t('zoneAction')} onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </>
  );
}

/** What the clock of that place shows now, so that a wrong choice is seen at once. */
function Clock({ zone }: { zone: string }) {
  const t = useTranslations('office');
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="self-end pb-2 text-muted-foreground" data-testid="time-there">
      {t('timeThere', { time: new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now) })}
    </p>
  );
}
