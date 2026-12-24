'use client';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { RecordFailure, StatePage } from '@/common/components/StatePage';
import { AppLink } from '@/common/navigation/links';

/** The way out of a page that cannot be shown. */
const home = <AppLink href="tenants" />;

export function PageMissing() {
  const t = useTranslations('common');
  return <StatePage testId="screen-missing" status={404} title={t('pageMissing')} text={t('pageMissingText')} home={home} />;
}

/** A record that is not in a list that came whole. */
export function RecordMissing() {
  const t = useTranslations('common');
  return <StatePage testId="record-missing" status={404} title={t('recordMissing')} text={t('recordMissingText')} home={home} />;
}

/** What a page of one record shows when the record could not be loaded. */
export const PageFailure = (props: Omit<ComponentProps<typeof RecordFailure>, 'home'>) => <RecordFailure home={home} {...props} />;
