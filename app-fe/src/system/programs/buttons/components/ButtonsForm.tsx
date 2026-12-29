'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Notice } from '@/common/components/feedback/Notice';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { Button } from '@/common/ui/button';
import type { Program, ProgramButtons } from '../../types';
import { useButtonsForm } from '../useButtonsForm';
import { ButtonEditor } from './ButtonEditor';
import { ButtonList } from './ButtonList';
import { RightsOfScreen } from './RightsOfScreen';
import { SettingsNotices } from '../../components/SettingsNotices';

type Props = { program: Program; loaded: ProgramButtons; waits: boolean; saved: boolean; onSaved: () => void; onReload: () => void };

export function ButtonsForm({ program, loaded, waits, saved, onSaved, onReload }: Props) {
  const t = useTranslations('programButtons');
  const common = useTranslations('common');
  const { form, data, save, at, open, change, add, check, refusalOf, startOver } = useButtonsForm({ program, loaded, onSaved });
  const [asking, setAsking] = useState(false);
  return (
    <form.AppForm>
      <form.Subscribe selector={(state) => state.values}>
        {(values) => {
          const { refusal, correcting, fields, messageOf } = refusalOf(values);
          const isWrong = (field: string) => fields.some(({ name }) => name === field || name.startsWith(`${field}.`));
          // A button of the page is a right of the product too, but it stands above already.
          const controls = program.own ? values.controls : values.controls.filter(({ code }) => !data.buttons.some((button) => button.code === code));
          return (
            <form.Frame refusal={refusal} className="grid gap-4">
              <SettingsNotices saved={saved} waits={waits ? t('tableWaits') : undefined} save={save} wrong={correcting ? t('wrong') : undefined} onReload={onReload} />
              {/* Always here, so that a save checks the buttons that are not open too. */}
              <form.Field name="buttons" validators={{ onSubmit: ({ fieldApi }) => check(fieldApi.form.state.values) }}>{() => null}</form.Field>
              <form.Fields canWrite className="grid gap-4">
                {at !== null && values.buttons[at] ? (
                  <ButtonEditor form={form} data={data} at={at} values={values} change={change} refused={messageOf} onBack={() => open(null)} />
                ) : (
                  <>
                    {data.places.length === 0 ? <Notice tone="info">{t('noPage')}</Notice> : <p className="text-muted-foreground">{t('text')}</p>}
                    <ButtonList data={data} values={values} isWrong={isWrong} onOpen={open} onChange={(buttons) => change({ buttons })} />
                    <RightsOfScreen form={form} program={program} controls={controls} wrong={messageOf('controls')} change={change} />
                  </>
                )}
              </form.Fields>
              <PanelButtons>
                {at === null && data.places.length > 0 && <Button variant="outline" data-testid="action-add-button" onClick={add}>{common('new')}</Button>}
                <form.Subscribe selector={(state) => !state.isDefaultValue}>
                  {(changed) => (
                    <>
                      <Button variant="outline" data-testid="action-discard-buttons" disabled={!changed} onClick={() => setAsking(true)}>{t('discard')}</Button>
                      <form.SubmitButton data-testid="action-save-buttons" disabled={!changed || waits}>{common('save')}</form.SubmitButton>
                    </>
                  )}
                </form.Subscribe>
              </PanelButtons>
            </form.Frame>
          );
        }}
      </form.Subscribe>
      <ConfirmDialog open={asking} title={common('discardTitle')} text={common('leaveText')} action={t('discard')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); startOver(); }} />
    </form.AppForm>
  );
}
