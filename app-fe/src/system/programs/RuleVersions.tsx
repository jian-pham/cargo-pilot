'use client';
import { useTranslations } from 'next-intl';
import { showMoment } from '@/common/api/moment';
import { Loading } from '@/common/components/Loading';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../shell/Failures';
import { useFieldTexts } from './button-texts';
import { useRuleVersions } from './hooks';
import { isSameRule, type Rule } from './rule-settings';

/** The times when this rule was changed. An old one is put into the form, and counts once that is saved. */
export function RuleVersions({ program, id, now, onUse }: { program: string; id: number; /** As it stands in the form. */ now: Rule; onUse: (rule: Rule) => void }) {
  const t = useTranslations('programRules');
  const conditions = useTranslations('programButtons');
  const texts = useFieldTexts();
  const { data, error, refetch } = useRuleVersions(program, id);
  if (!data) return error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  const sentence = (rule: Rule) => [
    ...rule.conditions.map(({ field, comparison, values }) => `${texts.field(field)} ${conditions(`comparisons.${comparison}`)} ${values.map(texts.value).join(', ')}`.trim()),
    `→ ${t(`actions.${rule.action}`)}, ${texts.field(rule.field)}: ${rule.value ?? rule.message ?? ''}`,
  ].join('; ');
  return (
    <section data-testid="rule-versions" aria-label={t('versions.open')} className="grid gap-3 rounded-md bg-sunken p-3">
      <ul className="grid gap-3">
        {data.data.map(({ number, time, by, rule }) => (
          <li key={number} data-testid={`version-${number}`} className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span>{showMoment(time)}</span>
              <span className="text-muted-foreground">{by}</span>
              {rule && <Badge variant={rule.state === 'ON' ? 'default' : 'secondary'}>{t(`states.${rule.state}`)}</Badge>}
              {rule && <span className="text-muted-foreground">{rule.companies ? rule.companies.map((code) => code.toUpperCase()).join(', ') : t('allCompanies')}</span>}
              {rule && (isSameRule(rule, now) ? <span className="ml-auto text-muted-foreground">{t('versions.same')}</span>
                : <Button variant="outline" size="xs" className="ml-auto" data-testid="action-use-version" onClick={() => onUse(rule)}>{t('versions.use')}</Button>)}
            </div>
            <p className="wrap-break-word">{rule ? sentence(rule) : t('versions.deleted')}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
