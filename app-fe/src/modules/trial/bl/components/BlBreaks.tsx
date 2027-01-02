'use client';
import { useIsMutating } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { Section } from '@/common/components/record/Section';
import { Button } from '@/common/ui/button';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/common/ui/field';
import { RadioGroup, RadioGroupItem } from '@/common/ui/radio-group';
import { type Fault, FAULTS } from '../faults';
import { type End, type Try, useBlCount, useSavePast } from '../hooks';

type Props = { fault: Fault; onBreak: (fault: Fault) => void; /** The last one. */ tried: Try; onTried: (end: End) => void; canWrite: boolean };

/** What the database says of the last try, so that nobody has to look there by hand. */
function Count({ tried }: Pick<Props, 'tried'>) {
  const t = useTranslations('demoBl.breaks');
  const { count, error } = useBlCount(tried);
  if (error) return <FailureNotice error={error} before={t('notCounted')} />;
  const { now, before } = count ?? { now: null, before: null };
  // The number only has to fit what the answer said. It cannot say what this screen did, because others save and delete too.
  const fits = before !== null && (tried.end === 'unsure' || now === before + (tried.end === 'added' ? 1 : 0));
  return (
    <p data-testid="bl-count" role="status" className="min-h-lh">
      {now !== null && t('count', { now })}
      {before !== null && <> {t('before', { before })} <strong className="font-semibold">{t(fits ? tried.end : 'others')}</strong></>}
    </p>
  );
}

/** Breaks the gate of this screen on purpose, or goes past it, and shows that nothing is saved. */
export function BlBreaks({ fault, onBreak, tried, onTried, canWrite }: Props) {
  const t = useTranslations('demoBl.breaks');
  const id = useId();
  const past = useSavePast(onTried);
  // Another gate takes the form away, and then nobody would hear how its save ended.
  const saving = useIsMutating() > 0;
  return (
    <Section title={t('title')}>
      <p className="text-muted-foreground">{t('text')}</p>
      <RadioGroup aria-label={t('title')} value={fault} disabled={saving} onValueChange={(next) => { past.reset(); onBreak(next); }} className="
        @2xl:grid-cols-2
        @5xl:grid-cols-3
      ">
        {FAULTS.map((name) => (
          <Field key={name} orientation="horizontal">
            <RadioGroupItem id={`${id}-${name}`} value={name} data-testid={`break-${name}`} aria-describedby={`${id}-${name}-text`} />
            <FieldContent>
              <FieldLabel htmlFor={`${id}-${name}`}>{t(`${name}.name`)}</FieldLabel>
              <FieldDescription id={`${id}-${name}-text`}>{t(`${name}.text`)}</FieldDescription>
            </FieldContent>
          </Field>
        ))}
      </RadioGroup>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button variant="outline" data-testid="action-save-past" disabled={!canWrite || saving} onClick={() => past.mutate()}>{t('past')}</Button>
        <p className="min-w-0 flex-1 basis-64 text-muted-foreground">{t('pastText')}</p>
      </div>
      {past.isError && <div data-testid="past-answer"><FailureNotice error={past.error} /></div>}
      {past.isSuccess && <div data-testid="past-answer"><Notice tone="error">{t('pastSaved')}</Notice></div>}
      {/* A new one for each fault: what came of a try under another one says nothing of this. */}
      <Count key={fault} tried={tried} />
    </Section>
  );
}
