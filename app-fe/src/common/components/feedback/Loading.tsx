'use client';
import { useTranslations } from 'next-intl';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Spinner } from '@/common/ui/spinner';

/** Stands where content will appear, in the middle of it. The text says what the spinner shows, so a screen reader skips the spinner. */
export function Loading() {
  return (
    <Empty role="status" data-loading className="h-full">
      <EmptyDescription className="flex items-center gap-2"><Spinner aria-hidden />{useTranslations('common')('loading')}</EmptyDescription>
    </Empty>
  );
}
