'use client';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { RecordFailure, RecordMissing as Missing, StatePage } from '@/common/components/feedback/StatePage';
import { AppLink } from '@/common/navigation/links';

/** The way out of a page that cannot be shown. */
const home = <AppLink href="tenants" />;

export function PageMissing() {
  const t = useTranslations('common');
  return <StatePage testId="screen-missing" status={404} title={t('pageMissing')} text={t('pageMissingText')} home={home} />;
}

/** A record that is not in a list that came whole. */
export const RecordMissing = () => <Missing home={home} />;

/** What a page of one record shows when the record could not be loaded. */
const PageFailure = (props: Omit<ComponentProps<typeof RecordFailure>, 'home'>) => <RecordFailure home={home} {...props} />;

/** In place of what is not here yet: why it could not be loaded, or that it is coming. */
export const NotLoaded = ({ error, onRetry }: { error: unknown; onRetry: ComponentProps<typeof PageFailure>['onRetry'] }) => (
  error ? <PageFailure error={error} onRetry={onRetry} /> : <Loading />
);
