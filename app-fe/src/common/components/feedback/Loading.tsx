'use client';
import { useTranslations } from 'next-intl';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Spinner } from '@/common/ui/spinner';

/**
 * Stands where content will appear, in the middle of it, with the running line at the top of the nearest positioned box: a tab, or a part of a
 * side panel. The text says what the spinner shows, so a screen reader skips the spinner.
 */
export function Loading() {
  return (
    <Empty role="status" data-loading className="h-full">
      <div aria-hidden className="absolute inset-x-0 top-0 cp-loading-bar" />
      <EmptyDescription className="flex items-center gap-2"><Spinner aria-hidden />{useTranslations('common')('loading')}</EmptyDescription>
    </Empty>
  );
}
