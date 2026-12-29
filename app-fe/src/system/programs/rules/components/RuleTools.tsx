'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/common/ui/button';
import { toForm, toRule } from '../rule-settings';
import type { ProgramRules, RuleValues } from '../../types';
import { RuleTrial } from './RuleTrial';
import { RuleVersions } from './RuleVersions';

type Tool = 'trial' | 'versions';

/** Below the values of a rule: a trial of it, and what it was before. One of them is open at a time. */
export function RuleTools({ data, rule, put }: { data: ProgramRules; rule: RuleValues; put: (values: Partial<RuleValues>) => void }) {
  const t = useTranslations('programRules');
  const [open, show] = useState<Tool | null>(null);
  const { id } = rule;
  const flip = (tool: Tool) => show(open === tool ? null : tool);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" data-testid="action-open-trial" aria-expanded={open === 'trial'} onClick={() => flip('trial')}>{t('trial.open')}</Button>
        {id !== null && <Button variant="outline" size="sm" data-testid="action-open-versions" aria-expanded={open === 'versions'} onClick={() => flip('versions')}>{t('versions.open')}</Button>}
      </div>
      {open === 'trial' && <RuleTrial program={data.code} fields={data.fields} rule={toRule(rule)} />}
      {open === 'versions' && id !== null && <RuleVersions program={data.code} id={id} now={toRule(rule)} onUse={(old) => put(toForm({ ...old, id }))} />}
    </>
  );
}
