'use client';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { ValueFailure } from '@/common/components/feedback/SaveFailure';
import { NamesBox } from '@/common/form/NamesBox';
import { Field, FieldDescription, FieldLabel } from '@/common/ui/field';
import type { LabelOption } from '../../options/types';

/** What the company calls a field or column, in each language. */
export function NameOf({ option, names, error, disabled, onChange, children }: { option: LabelOption; names: Record<string, string>; error?: unknown; disabled: boolean; onChange: (names: Record<string, string>) => void; children: ReactNode }) {
  const t = useTranslations('setup');
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{t('name')}</FieldLabel>
      <NamesBox id={id} data-testid="setup-name" names={names} instead={option.initial} first={useLocale()} maxLength={option.max ?? undefined} disabled={disabled} onChange={onChange}
        aria-invalid={error ? true : undefined} aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} />
      {error !== undefined && <ValueFailure id={`${id}-error`} error={error} />}
      <FieldDescription id={`${id}-help`}>{t('nameHelp')}</FieldDescription>
      {children}
    </Field>
  );
}
