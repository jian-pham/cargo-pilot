'use client';
import { CircleAlertIcon, HammerIcon, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactElement, type ReactNode, useContext, useState } from 'react';
import { statusOf, toneOf, traceOf } from '@/common/api/failure';
import { AppLink } from '@/common/navigation/links';
import { HomeContext } from '@/common/navigation/tab-context';
import { Button } from '@/common/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/common/ui/empty';
import { CopyField } from '../CopyField';

const TONES = {
  error: { icon: CircleAlertIcon, look: 'bg-destructive-subtle text-destructive', code: 'text-destructive' },
  warning: { icon: TriangleAlertIcon, look: 'bg-warning-subtle text-warning', code: 'text-warning' },
  planned: { icon: HammerIcon, look: 'bg-muted text-muted-foreground', code: '' },
};

/** Without a `status` nothing went wrong, and the screen is only not there yet, unless `failed` says that there was no answer to have one. */
type HeaderProps = { status?: number; failed?: true; title: string; text: string };
type Home = {
  /** The link to the first page, where that is not the home of a company. */
  home?: ReactElement;
};
type Props = HeaderProps & Home & { testId: string; /** Between the words and the buttons. */ below?: ReactNode; children?: ReactNode };

/** The icon, the status and the words alone, for a page that has its own way on, such as the one to sign in. */
export function StateHeader({ status, failed, title, text }: HeaderProps) {
  const { icon: Icon, look, code } = TONES[status || failed ? toneOf(status ?? null) : 'planned'];
  return (
    <EmptyHeader role={status || failed ? 'alert' : undefined}>
      <EmptyMedia variant="icon" className={`size-14 rounded-full ${look}`}><Icon aria-hidden className="size-7" /></EmptyMedia>
      {status && <div data-testid="status-code" className={`text-2xl font-semibold tabular-nums ${code}`}>{status}</div>}
      <EmptyTitle className="text-base">{title}</EmptyTitle>
      <EmptyDescription>{text}</EmptyDescription>
    </EmptyHeader>
  );
}

/** Stands in a tab where a screen cannot: what happened, what to do about it, and a way out. */
export function StatePage({ testId, home, below, children, ...header }: Props) {
  const t = useTranslations('common');
  const first = useContext(HomeContext);
  return (
    <Empty data-testid={testId} className="min-h-80 py-16">
      <StateHeader {...header} />
      {below && <div className="w-full max-w-sm text-left">{below}</div>}
      <EmptyContent className="flex-row justify-center">
        {children}
        <Button variant="outline" nativeButton={false} render={home ?? <AppLink href={first} />} data-testid="action-home">{t('goHome')}</Button>
      </EmptyContent>
    </Empty>
  );
}

type FailureProps = Home & { error: unknown; /** Rests the button while the promise that it gives is open. */ onRetry: () => unknown };

function Retry({ onRetry }: Pick<FailureProps, 'onRetry'>) {
  const t = useTranslations('common');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onRetry();
    } finally {
      setBusy(false);
    }
  };
  // No native button: inside a form that one rests with the fields, and who may only read could not ask again.
  return <Button nativeButton={false} render={<div />} data-testid="action-retry" disabled={busy} className="
    aria-disabled:pointer-events-none aria-disabled:opacity-50
  " onClick={() => void run()}>{t(busy ? 'loading' : 'retry')}</Button>;
}

/**
 * Stands where something could not be loaded and nothing older is there to show: the page of the table "Which failure gets a page"
 * (02-design/frontend-errors.md). A list that is shown already keeps its rows instead, with a message.
 */
export function ReadFailure({ error, onRetry, home }: FailureProps) {
  const t = useTranslations('failures');
  const common = useTranslations('common');
  const status = statusOf(error);
  if (status === 404) return <StatePage testId="screen-missing" status={404} title={common('pageMissing')} text={common('pageMissingText')} home={home} />;
  if (status === 403) return <StatePage testId="screen-forbidden" status={403} title={t('forbidden')} text={common('askAdministrator')} home={home} />;
  // The same would be refused again.
  if (status === 400) return <StatePage testId="read-failed" status={400} title={t('wrong')} text={t('malformedText')} home={home} />;
  const retry = <Retry onRetry={onRetry} />;
  if (status === null) return <StatePage testId="read-failed" failed title={t('noConnection')} text={t('noConnectionText')} home={home}>{retry}</StatePage>;
  if (status === 503) return <StatePage testId="read-failed" status={503} title={t('unavailable')} text={t('unavailableText')} home={home}>{retry}</StatePage>;
  const trace = traceOf(error);
  return (
    <StatePage testId="read-failed" status={status} title={t('wrong')} text={t('wrongText')} home={home} below={trace && <CopyField label={t('traceId')} value={trace} />}>{retry}</StatePage>
  );
}

/** Also for a record that is not in a list that came whole. */
export function RecordMissing({ home }: Home) {
  const t = useTranslations('common');
  return <StatePage testId="record-missing" status={404} title={t('recordMissing')} text={t('recordMissingText')} home={home} />;
}

/** What a screen of one record shows when the record could not be loaded. */
export function RecordFailure(props: FailureProps) {
  const t = useTranslations('common');
  const status = statusOf(props.error);
  if (status === 404) return <RecordMissing home={props.home} />;
  if (status === 403) return <StatePage testId="record-forbidden" status={403} title={t('recordForbidden')} text={t('askAdministrator')} home={props.home} />;
  return <ReadFailure {...props} />;
}
