'use client';
import { AppWindowIcon, Building2Icon, HandshakeIcon, ListTreeIcon, PackageIcon, ScrollTextIcon, ShieldCheckIcon, UserCogIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SideBar, SideBarItem } from '@/common/menu/SideBar';
import { tabId } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { openTarget, useTabs } from '@/common/navigation/tabs';

/** The whole menu. Each entry is a folder of src/system and a page in pages.ts. */
const MENU = [
  ['tenants', Building2Icon], ['customers', HandshakeIcon], ['packages', PackageIcon], ['programs', AppWindowIcon], ['menu', ListTreeIcon],
  ['starting-roles', ShieldCheckIcon], ['administrators', UserCogIcon], ['log', ScrollTextIcon],
] as const;

/** The menu at the side. `page` and `search` are what the address shows now. */
export function SystemMenuBar({ wide, page, search }: { wide: boolean; page: string; search: string }) {
  const t = useTranslations('system');
  const { tabs } = useTabs();
  return (
    <SideBar initialWide={wide}>
      {MENU.map(([name, Icon]) => {
        const selected = page === name || page.startsWith(`${name}/`);
        return (
          <SideBarItem key={name} name={t(name)} icon={<Icon aria-hidden />} selected={selected}
            render={(item) => <AppLink href={openTarget(tabs, name, tabId(page, search))} data-testid={`menu-${name}`} aria-current={selected ? (page === name ? 'page' : true) : undefined} {...item} />} />
        );
      })}
    </SideBar>
  );
}
