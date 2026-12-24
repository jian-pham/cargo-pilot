'use client';
import { FileQuestionIcon, LockIcon, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ApiFailure } from '@/common/api/http';
import { useErrorText } from '@/common/api/errors';
import { AppLink } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/common/ui/empty';
import { Notice } from './Notice';

type Props = { icon: LucideIcon; title: string; text: string; testId: string; urgent?: boolean; children?: ReactNode };

/** Stands in a tab where a screen cannot: what happened, what to do about it, and a way out. */
export function StatePage({ icon: Icon, title, text, testId, urgent = true, children }: Props) {
  const t = useTranslations('common');
  return (
    <Empty data-testid={testId} role={urgent ? 'alert' : undefined} className="min-h-80 py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12 rounded-full [&_svg]:size-6"><Icon aria-hidden /></EmptyMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        {children}
        <Button variant="outline" nativeButton={false} render={<AppLink href="" />} data-testid="action-home">{t('goHome')}</Button>
      </EmptyContent>
    </Empty>
  );
}

/** What a screen of one record shows when the record could not be loaded. */
export function RecordFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const status = error instanceof ApiFailure ? error.error.status : null;
  if (status === 404) return <StatePage testId="record-missing" icon={FileQuestionIcon} title={t('recordMissing')} text={t('recordMissingText')} />;
  if (status === 403) return <StatePage testId="record-forbidden" icon={LockIcon} title={t('recordForbidden')} text={t('askAdministrator')} />;
  return <Notice tone="error" action={<Button variant="outline" size="xs" onClick={onRetry}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>;
}
