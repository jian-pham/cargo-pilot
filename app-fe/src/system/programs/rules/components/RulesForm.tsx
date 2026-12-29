'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { Button } from '@/common/ui/button';
import type { Program, ProgramRules } from '../../types';
import { useRulesForm } from '../useRulesForm';
import { RuleEditor } from './RuleEditor';
import { RuleList } from './RuleList';
import { SettingsNotices } from '../../components/SettingsNotices';

const MOST_RULES = 50;

type Props = { program: Program; loaded: ProgramRules; saved: boolean; onSaved: () => void; onReload: () => void };

export function RulesForm({ program, loaded, saved, onSaved, onReload }: Props) {
  const t = useTranslations('programRules');
  const common = useTranslations('common');
  const { form, data, save, at, open, change, add, check, refusalOf, question, startOver } = useRulesForm({ program, loaded, onSaved });
  const [asking, setAsking] = useState(false);
  return (
    <form.AppForm>
      <form.Subscribe selector={(state) => state.values.rules}>
        {(rules) => {
          const { refusal, correcting, fields, messageOf } = refusalOf(rules);
          return (
            <form.Frame refusal={refusal} confirm={question} className="grid gap-4">
              <SettingsNotices saved={saved} save={save} wrong={correcting ? t('wrong') : undefined} onReload={onReload} />
              {/* Always here, so that a save checks the rules that are not open too. */}
              <form.Field name="rules" validators={{ onSubmit: ({ value }) => check(value) }}>{() => null}</form.Field>
              <form.Fields canWrite className="grid gap-4">
                {at !== null && rules[at] ? (
                  <RuleEditor form={form} data={data} at={at} rules={rules} change={change} refused={messageOf} onBack={() => open(null)} />
                ) : (
                  <>
                    <p className="text-muted-foreground">{t('text')}</p>
                    <RuleList data={data} rules={rules} isWrong={(i) => fields.some(({ name }) => name.startsWith(`rules[${i}].`))} onOpen={open} onChange={change} />
                  </>
                )}
              </form.Fields>
              <PanelButtons>
                {at === null && data.fields.length > 0 && <Button variant="outline" data-testid="action-add-rule" disabled={rules.length >= MOST_RULES} onClick={add}>{common('new')}</Button>}
                <form.Subscribe selector={(state) => !state.isDefaultValue}>
                  {(changed) => (
                    <>
                      <Button variant="outline" data-testid="action-discard-rules" disabled={!changed} onClick={() => setAsking(true)}>{t('discard')}</Button>
                      <form.SubmitButton data-testid="action-save-rules" disabled={!changed}>{common('save')}</form.SubmitButton>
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
