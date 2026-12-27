'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ApiFailure } from '@/common/api/http';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { PanelButtons } from '@/common/components/PanelButtons';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../shell/Failures';
import { refusalOf } from './conditions';
import { useProgramNames, useProgramRules, useSaveProgramRules } from './hooks';
import { newlyRefusing, newRule, problemsOfRules, type ProgramRules, type RuleValues, toForm, toRule } from './rule-settings';
import { RuleEditor } from './RuleEditor';
import { RuleList } from './RuleList';
import type { Program } from './types';

const MOST_RULES = 50;

/** Logic that is added to the save of a record, in the side panel of its program (02-design/logic.md). All rules are saved together, apart from the table. */
export function RulesTab({ program }: { program: Program }) {
  const t = useTranslations('programRules');
  return program.reserved ? <Notice tone="info">{t('noRecord')}</Notice> : <Loaded program={program} />;
}

function Loaded({ program }: { program: Program }) {
  const t = useTranslations('programRules');
  const nameOf = useProgramNames();
  const { data, error, refetch } = useProgramRules(program.code);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState(false);
  if (!data) return error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  const { fields, rules, setAt } = data.data;
  if (fields.length === 0 && rules.length === 0) {
    return setAt
      ? <Notice tone="info">{t('setAt', { name: nameOf(setAt) })} <AppLink href={`programs${withOpen('', setAt)}`} data-testid="link-rules" className="
        underline
      ">{t('toSetAt')}</AppLink></Notice>
      : <Notice tone="info">{t('noRecord')}</Notice>;
  }
  return (
    <RulesForm key={round} program={program} loaded={data.data} saved={saved} onSaved={() => { setSaved(true); setRound(round + 1); }}
        onReload={() => void refetch().then(({ isSuccess }) => { if (isSuccess) { setSaved(false); setRound(round + 1); } })} />
  );
}

type FormProps = { program: Program; loaded: ProgramRules; /** Says so until something is changed again. */ saved: boolean; onSaved: () => void; onReload: () => void };

/** Only so that the parts of the form can name its type. */
const useRulesForm = (rules: RuleValues[], submit: (rules: RuleValues[]) => Promise<void>) => useAppForm({ defaultValues: { rules }, onSubmit: ({ value }) => submit(value.rules) });
export type RulesFormApi = ReturnType<typeof useRulesForm>;

function RulesForm({ program, loaded, saved, onSaved, onReload }: FormProps) {
  const t = useTranslations('programRules');
  const common = useTranslations('common');
  const errors = useTranslations('fieldErrors');
  // What the form started from. Its number tells the backend whether somebody else was faster.
  const [data] = useState(loaded);
  const save = useSaveProgramRules(program.code);
  /** The one whose values are open instead of the list. */
  const [at, open] = useState<number | null>(null);
  /** After the first try to save, what is wrong is shown, and goes as soon as it is corrected. */
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const form = useRulesForm(data.rules.map(({ rule }) => toForm(rule)), async (rules) => {
    try {
      await save.mutateAsync({ number: data.number, rules: rules.map(toRule) });
      onSaved();
    } catch { /* shown above the rules and at the fields */ }
  });
  /** What the backend refused names places in the list, so it is forgotten when these change. */
  const change = (rules: RuleValues[]) => { save.reset(); form.setFieldValue('rules', rules); };
  /** A rule that refuses can stop the work of a company at once. */
  const question = () => {
    const stopping = newlyRefusing(form.state.values.rules.map(toRule), data.rules.map(({ rule }) => rule));
    return stopping.length > 0
      ? t('askRefusing', { rules: stopping.map(({ name, companies }) => `“${name}” (${companies ? companies.map((code) => code.toUpperCase()).join(', ') : t('allCompanies')})`).join(', ') }) : undefined;
  };
  return (
    <form.AppForm>
      <form.Subscribe selector={(state) => state.values.rules}>
        {(rules) => {
          const wrong = tried ? problemsOfRules(rules) : {};
          const correcting = Object.keys(wrong).length > 0;
          const refusal = correcting ? refusalOf(wrong, errors) : save.error;
          const refused = refusal instanceof ApiFailure ? refusal.error.fields : [];
          return (
            <form.Frame refusal={refusal} confirm={question} className="grid gap-4">
              {saved && <form.Subscribe selector={(state) => state.isDefaultValue}>{(same) => same && <Notice tone="success">{common('saved')}</Notice>}</form.Subscribe>}
              {save.isError && !correcting && <SaveFailure error={save.error} onReload={onReload} />}
              {correcting && <Notice tone="error">{t('wrong')}</Notice>}
              {/* Always here, so that a save checks the rules that are not open too. */}
              <form.Field name="rules" validators={{ onSubmit: ({ value }) => { setTried(true); return Object.keys(problemsOfRules(value)).length > 0 ? 'invalid' : undefined; } }}>{() => null}</form.Field>
              <form.Fields canWrite className="grid gap-4">
                {at !== null && rules[at] ? (
                  <RuleEditor form={form} data={data} at={at} rules={rules} change={change} refused={(name) => refused.find((one) => one.name === name)?.message} onBack={() => open(null)} />
                ) : (
                  <>
                    <p className="text-muted-foreground">{t('text')}</p>
                    <RuleList data={data} rules={rules} isWrong={(i) => refused.some(({ name }) => name.startsWith(`rules[${i}].`))} onOpen={open} onChange={change} />
                  </>
                )}
              </form.Fields>
              <PanelButtons>
                {at === null && data.fields.length > 0 && (
                  <Button variant="outline" data-testid="action-add-rule" disabled={rules.length >= MOST_RULES} onClick={() => { change([...rules, newRule(data.fields)]); open(rules.length); }}>{common('new')}</Button>
                )}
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
        onConfirm={() => { setAsking(false); setTried(false); open(null); save.reset(); form.reset(); }} />
    </form.AppForm>
  );
}
