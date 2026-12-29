import { getTranslations } from 'next-intl/server';
import { StateHeader } from '@/common/components/feedback/StatePage';
import { onSystemPage } from '@/common/navigation/request';
import { Empty, EmptyContent } from '@/common/ui/empty';

/** An address outside the frames of both sites, such as /login/x. Inside a frame its own `not-found.tsx` answers. */
export default async function NotFound() {
  const common = await getTranslations('common');
  const home = (await onSystemPage()) ? '/system' : '/';
  return (
    <Empty data-testid="page-missing" className="min-h-dvh">
      <StateHeader status={404} title={common('pageMissing')} text={common('pageMissingText')} />
      {/* The page loads anew: there is no frame here that could follow a link. */}
      <EmptyContent><a href={home} data-testid="action-home" className="text-primary hover:underline">{common('goHome')}</a></EmptyContent>
    </Empty>
  );
}
