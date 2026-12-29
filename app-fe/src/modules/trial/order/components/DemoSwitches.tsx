'use client';
import { RotateCcwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { Loading } from '@/common/components/feedback/Loading';
import { PreferenceSelect } from '@/common/components/preferences/PreferenceSelect';
import { Section } from '@/common/components/record/Section';
import { Button } from '@/common/ui/button';
import { useDemoOptions } from '../hooks';
import { useTried } from '../useTried';

/** Every option of the demo, to turn on and off beside the screen that it changes. Nothing is kept for the company. */
export function DemoSwitches() {
  const t = useTranslations('demoOrder');
  const { data, error } = useDemoOptions();
  const { tried, choose, forget } = useTried();
  return (
    <Section title={t('switches')} action={<Button size="sm" variant="outline" data-testid="action-forget-tried" disabled={Object.keys(tried).length === 0} onClick={forget}><RotateCcwIcon aria-hidden />{t('asCompany')}</Button>}>
      <p className="text-muted-foreground">{t('switchesText')}</p>
      {!data && (error ? <FailureNotice error={error} /> : <Loading />)}
      {data?.data.filter(({ choices }) => choices.length > 0).map(({ name, label, help, choices, value, initial }) => (
        <div key={name} className="grid gap-1 *:data-[slot=select-trigger]:w-full" data-testid={`option-${name}`}>
          <p className="font-medium">{label} <code className="text-xs font-normal text-muted-foreground">{name}</code></p>
          <PreferenceSelect label={label} testId={`try-${name}`} value={tried[name] ?? value ?? initial} options={choices} onChoose={(choice) => choose(name, choice)} />
          <p className="text-xs text-muted-foreground">{help}</p>
        </div>
      ))}
    </Section>
  );
}
