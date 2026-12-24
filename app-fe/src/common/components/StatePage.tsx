'use client';
import { CircleAlertIcon, HammerIcon, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactElement, ReactNode } from 'react';
import { statusOf, toneOf } from '@/common/api/http';
import { useErrorText } from '@/common/api/errors';
import { AppLink } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/common/ui/empty';
import { Notice } from './Notice';

const TONES = {
  error: { icon: CircleAlertIcon, look: 'bg-destructive-subtle text-destructive', code: 'text-destructive' },
  warning: { icon: TriangleAlertIcon, look: 'bg-warning-subtle text-warning', code: 'text-warning' },
  planned: { icon: HammerIcon, look: 'bg-muted text-muted-foreground', code: '' },
};

/** Without a `status` nothing went wrong: the screen is only not there yet. */
type HeaderProps = { status?: number; title: string; text: string };
type Home = {
  /** The link to the first page, where that is not the home of a company. */
  home?: ReactElement;
};
type Props = HeaderProps & Home & { testId: string; children?: ReactNode };

/** The icon, the status and the words alone, for a page that has its own way on, such as the one to sign in. */
export function StateHeader({ status, title, text }: HeaderProps) {
  const { icon: Icon, look, code } = TONES[status ? toneOf(status) : 'planned'];
  return (
    <EmptyHeader role={status ? 'alert' : undefined}>
      <EmptyMedia variant="icon" className={`size-14 rounded-full ${look}`}><Icon aria-hidden className="size-7" /></EmptyMedia>
      {status && <div data-testid="status-code" className={`text-2xl font-semibold tabular-nums ${code}`}>{status}</div>}
      <EmptyTitle className="text-base">{title}</EmptyTitle>
      <EmptyDescription>{text}</EmptyDescription>
    </EmptyHeader>
  );
}

/** Stands in a tab where a screen cannot: what happened, what to do about it, and a way out. */
export function StatePage({ testId, home = <AppLink href="" />, children, ...header }: Props) {
  const t = useTranslations('common');
  return (
    <Empty data-testid={testId} className="min-h-80 py-16">
      <StateHeader {...header} />
      <EmptyContent className="flex-row justify-center">
        {children}
        <Button variant="outline" nativeButton={false} render={home} data-testid="action-home">{t('goHome')}</Button>
      </EmptyContent>
    </Empty>
  );
}

/** What a screen of one record shows when the record could not be loaded. */
export function RecordFailure({ error, onRetry, home }: Home & { error: unknown; onRetry: () => void }) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const status = statusOf(error);
  if (status === 404) return <StatePage testId="record-missing" status={404} title={t('recordMissing')} text={t('recordMissingText')} home={home} />;
  if (status === 403) return <StatePage testId="record-forbidden" status={403} title={t('recordForbidden')} text={t('askAdministrator')} home={home} />;
  return <Notice tone={toneOf(status)} status={status} action={<Button variant="outline" size="xs" onClick={onRetry}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>;
}
