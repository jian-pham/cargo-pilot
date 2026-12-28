'use client';
import { useTranslations } from 'next-intl';

/** Where a value comes from. */
export function From({ place }: { place: string }) {
  return <p className="text-xs text-muted-foreground" data-testid="setup-from">{useTranslations('setup')('from', { place })}</p>;
}

/** From this screen when it has a value of its `own`, else from the product. */
export function FromHere({ own }: { own: boolean }) {
  const t = useTranslations('setup');
  return <From place={t(own ? 'thisScreen' : 'product')} />;
}
