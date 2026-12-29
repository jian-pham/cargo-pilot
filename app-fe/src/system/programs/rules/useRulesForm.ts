'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { useSaveProgramRules } from '../hooks';
import { refusalNow } from '../refusal';
import { newlyRefusing, newRule, problemsOfRules, toForm, toRule } from './rule-settings';
import type { Program, ProgramRules, RuleValues } from '../types';

/** Only so that the parts of the form can name its type. */
const useSettingsForm = (rules: RuleValues[], submit: (rules: RuleValues[]) => Promise<void>) => useAppForm({ defaultValues: { rules }, onSubmit: ({ value }) => submit(value.rules) });
export type RulesFormApi = ReturnType<typeof useSettingsForm>;

/** The form of all rules of a program: its values, what is wrong with them, and which rule is open. */
export function useRulesForm({ program, loaded, onSaved }: { program: Program; loaded: ProgramRules; onSaved: () => void }) {
  const t = useTranslations('programRules');
  const errors = useTranslations('fieldErrors');
  // What the form started from. Its number tells the backend whether somebody else was faster.
  const [data] = useState(loaded);
  const save = useSaveProgramRules(program.code);
  /** The one whose values are open instead of the list. */
  const [at, open] = useState<number | null>(null);
  /** After the first try to save, what is wrong is shown, and goes as soon as it is corrected. */
  const [tried, setTried] = useState(false);
  const form = useSettingsForm(data.rules.map(({ rule }) => toForm(rule)), async (rules) => {
    try {
      await save.mutateAsync({ number: data.number, rules: rules.map(toRule) });
      onSaved();
    } catch { /* shown above the rules and at the fields */ }
  });
  /** What the backend refused names places in the list, so it is forgotten when these change. */
  const change = (rules: RuleValues[]) => { save.reset(); form.setFieldValue('rules', rules); };
  return {
    form, data, save, at, open, change,
    add: () => { const { rules } = form.state.values; change([...rules, newRule(data.fields)]); open(rules.length); },
    /** The check before a save. From then on what is wrong is shown. */
    check: (rules: RuleValues[]) => { setTried(true); return Object.keys(problemsOfRules(rules)).length > 0 ? 'invalid' : undefined; },
    refusalOf: (rules: RuleValues[]) => refusalNow(tried ? problemsOfRules(rules) : {}, save.error, errors),
    /** Before saving: a rule that refuses can stop the work of a company at once. */
    question: () => {
      const stopping = newlyRefusing(form.state.values.rules.map(toRule), data.rules.map(({ rule }) => rule));
      return stopping.length > 0
        ? t('askRefusing', { rules: stopping.map(({ name, companies }) => `“${name}” (${companies ? companies.map((code) => code.toUpperCase()).join(', ') : t('allCompanies')})`).join(', ') }) : undefined;
    },
    startOver: () => { setTried(false); open(null); save.reset(); form.reset(); },
  };
}
