'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice, SaveFailure } from '@/common/components/feedback/SaveFailure';
import { Card, CardContent } from '@/common/ui/card';
import type { Bl } from '../types';
import { useBlEditor } from '../useBlEditor';
import { BlBooking } from './BlBooking';
import { BlContainers } from './BlContainers';
import { BlFreight } from './BlFreight';
import { BlHeader } from './BlHeader';
import { BlMarks } from './BlMarks';
import { BlPage } from './BlPage';
import { BlParts } from './BlParts';

/** Every field that any company has, and not one word about options: what is shown and what must be filled in is in `opts.ts`. */
export function BlEditor({ canWrite, ...start }: { bl: Bl | null; nth: number; tabKey: string; canWrite: boolean }) {
  const t = useTranslations('demoBl');
  const common = useTranslations('common');
  const failures = useTranslations('failures');
  const { saved, title, form, save, remove, latest, reload, deleteBl, part, setPart, round } = useBlEditor(start);
  const rests = remove.isPending || latest.isPending;
  return (
    <BlPage kept={saved?.choices}>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid min-w-0 grid-cols-1 gap-4">
          <BlHeader title={title} isSaved={saved !== null} canWrite={canWrite} deleting={rests} onDelete={() => { if (saved) void deleteBl(saved); }}>
            <form.SubmitButton disabled={rests}>{common('save')}</form.SubmitButton>
          </BlHeader>
          {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
          {remove.isError && <FailureNotice error={remove.error} />}
          {save.isError && <SaveFailure error={save.error} onReload={saved ? () => void reload(saved.id) : undefined} />}
          {latest.isError && <FailureNotice error={latest.error} before={failures('notRefreshed')} />}
          <form.Fields canWrite={canWrite && !rests} className="grid grid-cols-1 gap-4">
            <Card>
              <CardContent className="grid items-start gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
                <form.AppField name="number">{(field) => <field.TextInput label={t('number')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
                <form.AppField name="masterNumber">{(field) => <field.TextInput label={t('masterNumber')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
                <form.AppField name="bookingNumber">{(field) => <field.TextInput label={t('bookingNumber')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
                <form.AppField name="salesPerson">{(field) => <field.TextInput label={t('salesPerson')} maxLength={100} autoComplete="off" />}</form.AppField>
              </CardContent>
            </Card>
            <form.Subscribe selector={({ isSubmitting }) => isSubmitting}>
              {(busy) => {
                const disabled = busy || rests || !canWrite;
                return (
                  <BlParts part={part} onPart={setPart}>{{
                    booking: <BlBooking form={form} saved={saved} disabled={disabled} />,
                    containers: <BlContainers key={round} form={form} disabled={disabled} />,
                    marks: <BlMarks form={form} />,
                    freight: <BlFreight key={round} form={form} saved={saved} disabled={disabled} />,
                  }}</BlParts>
                );
              }}
            </form.Subscribe>
          </form.Fields>
        </form.Frame>
      </form.AppForm>
    </BlPage>
  );
}
