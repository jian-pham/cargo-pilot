'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { TabHost, type TabSite } from '@/common/tabs/TabHost';
import { HOME, isPage, PAGES } from './pages';

/** The pages in tabs, as the screens of the tenants. Every system administrator may open all of them. */
export function SystemTabs({ loginId, ...address }: { loginId: string; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('system');
  const tenants = useTranslations('tenants');
  const client = useQueryClient();
  const site: TabSite = {
    // No tenant has this name: a code has no space.
    owner: `system administration/${loginId}`,
    home: HOME,
    isKnown: isPage,
    isAllowed: isPage,
    title: ({ path }) => (path === 'tenants/new' ? tenants('new') : isPage(path) ? t(path) : path),
    screen: () => null,
    // Pages do not say what they load, so all is old from now on. Only what is drawn anew asks again; the other tabs do not.
    reload: () => void client.invalidateQueries({ refetchType: 'none' }),
    draw: ({ path }) => {
      if (!isPage(path)) return null;
      const Page = PAGES[path];
      return <Page />;
    },
  };
  return <TabHost site={site} {...address} />;
}
