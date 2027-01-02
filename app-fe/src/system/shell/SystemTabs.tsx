'use client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Tab } from '@/common/navigation/tabs';
import { TabHost, type TabSite } from '@/common/tabs/TabHost';
import { CONTEXT } from './context';
import { HOME, isPage, PAGES } from './pages';

const AROUND = [CONTEXT];

function draw({ path }: Tab) {
  if (!isPage(path)) return null;
  const Page = PAGES[path];
  return <Page />;
}

/** The pages in tabs, as the screens of the tenants. Every system administrator may open all of them. */
export function SystemTabs({ loginId, ...address }: { loginId: string; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('system');
  const tenants = useTranslations('tenants');
  const site: TabSite = {
    // No tenant has this name: a code has no space.
    owner: `system administration/${loginId}`,
    home: HOME,
    isKnown: isPage,
    isAllowed: isPage,
    title: ({ path }) => (path === 'tenants/new' ? tenants('new') : isPage(path) ? t(path) : path),
    screen: () => null,
    around: AROUND,
    draw,
  };
  return <TabHost site={site} {...address} />;
}
