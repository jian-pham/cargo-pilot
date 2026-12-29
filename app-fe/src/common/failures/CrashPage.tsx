'use client';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { StateHeader } from '@/common/components/feedback/StatePage';
import { isSystem } from '@/common/navigation/address';
import { Button } from '@/common/ui/button';
import { Empty, EmptyContent } from '@/common/ui/empty';
import { reportError } from './report';

/** In place of the whole page, when what is around the tabs failed. Both ways out load the page anew: what failed may still be in memory. */
export function CrashPage({ error }: { error: unknown }) {
  const t = useTranslations('failures');
  const common = useTranslations('common');
  const home = isSystem(usePathname()) ? '/system' : '/';
  useEffect(() => reportError(error, 'frame'), [error]);
  return (
    <Empty data-testid="page-crashed" className="min-h-dvh">
      <StateHeader failed title={t('pageCrashed')} text={t('pageCrashedText')} />
      <EmptyContent className="flex-row justify-center">
        <Button data-testid="action-reload-page" onClick={() => location.reload()}>{t('reload')}</Button>
        <Button variant="outline" nativeButton={false} render={<a href={home} />} data-testid="action-home">{common('goHome')}</Button>
      </EmptyContent>
    </Empty>
  );
}
