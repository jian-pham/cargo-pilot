'use client';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { Button } from '@/common/ui/button';
import { watchPresses } from './actions';
import { reportError } from './report';

const SHOWN = 10_000;
/** The browser says this when it draws later than it wanted to. Nothing is wrong then. */
const HARMLESS = /^ResizeObserver loop/;
/** An error of an extension of the browser is not ours, and its user could do nothing about it here. */
const isForeign = (error: unknown) => error instanceof Error && /\b[\w-]+-extension:\/\//.test(error.stack ?? '');

/**
 * On every page of both sites: hears what no boundary catches, an error in an event or in a promise that was forgotten. The screen stays, and a short
 * message says that something is wrong. It is drawn here and not as a toast, whose code might be what could not be loaded.
 */
export function UncaughtErrors() {
  const t = useTranslations('failures');
  const common = useTranslations('common');
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const tell = (error: unknown, place: 'event' | 'promise') => {
      if (isForeign(error)) return;
      reportError(error, place);
      setShown((n) => n + 1);
    };
    // Without an error it comes from a script of another site, which tells us nothing.
    const onError = ({ error, message }: ErrorEvent) => { if (error != null && !HARMLESS.test(message)) tell(error, 'event'); };
    const onRejection = ({ reason }: PromiseRejectionEvent) => { if (!(reason instanceof DOMException && reason.name === 'AbortError')) tell(reason, 'promise'); };
    const stop = watchPresses();
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      stop();
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(0), SHOWN);
    return () => clearTimeout(timer);
  }, [shown]);
  if (!shown) return null;
  return (
    <div data-testid="unexpected-error" className="
      fixed top-14 right-4 z-50 w-96 max-w-[calc(100%-2rem)] rounded-lg bg-popover shadow-popover
    ">
      <Notice tone="error" action={<Button variant="ghost" size="icon-xs" aria-label={common('close')} onClick={() => setShown(0)}><XIcon aria-hidden /></Button>}>{t('unexpected')}</Notice>
    </div>
  );
}
