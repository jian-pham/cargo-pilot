'use client';
import { cn } from 'cn';
import { ChevronRightIcon, HouseIcon, SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { iconName, MENU_ICONS } from '@/common/menu/icons';
import { SideBar, SideBarItem } from '@/common/menu/SideBar';
import { parseTab } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import type { Program } from '@/modules/platform/types';
import { trialPrograms } from '../trial/screens';
import { buildTree } from './menu-tree';
import { MenuPanel } from './MenuPanel';

const SEARCH = 'SEARCH';

/**
 * The areas at the side, with their names or as icons only. An area opens a panel over the screen, with a column for each of its
 * groups, and choosing a screen closes it again; see 02-design/menu.md.
 */
export function SideMenu({ programs, path, here, initialWide }: { programs: Program[]; path: string; here: string; initialWide: boolean }) {
  const t = useTranslations('shell');
  const [open, setOpen] = useState(false);
  // What opened the panel last. It stays when the panel closes, so the focus finds its way back.
  const [opened, setOpened] = useState(SEARCH);
  const nav = useRef<HTMLElement>(null);
  const all = [...programs, ...trialPrograms];
  const shown = all.filter((p) => !p.hidden);
  useShortcuts({ 'menu.search': () => { setOpened(SEARCH); setOpen(true); } });
  const code = parseTab(path)?.code;
  const current = all.find((p) => p.code === code);

  const opener = (id: string, name: string, icon: ReactNode, selected = false) => (
    <SideBarItem key={id} name={name} icon={icon} selected={selected}
      end={id !== SEARCH && <ChevronRightIcon aria-hidden className="transition-transform group-aria-expanded/area:rotate-180 max-lg:hidden" />}
      render={({ className, ...item }) => (
        <PopoverTrigger id={`menu-${id}`} render={<Button variant="ghost" data-testid={id === SEARCH ? 'action-menu-search' : `area-${id}`} className={cn(`
          group/area
        `, className)} {...item} />} />
      )} />
  );

  return (
    <Popover open={open} triggerId={`menu-${opened}`} onOpenChange={(next, { trigger }) => {
      setOpen(next);
      if (next && trigger) setOpened(trigger.id.slice('menu-'.length));
    }}>
      <SideBar ref={nav} initialWide={initialWide}>
        {opener(SEARCH, t('searchMenu'), <SearchIcon aria-hidden />)}
        <SideBarItem name={t('home')} icon={<HouseIcon aria-hidden />} selected={path === ''}
          render={(item) => <AppLink href="" aria-current={path === '' ? 'page' : undefined} data-testid="menu-HOME" {...item} />} />
        {buildTree(shown).map((area) => {
          const Icon = MENU_ICONS[iconName(area.code, area.icon)]!;
          return opener(area.code, area.name, <Icon aria-hidden />, area.code === current?.area.code);
        })}
      </SideBar>
      <PopoverContent anchor={nav} side="right" align="start" sideOffset={0} collisionPadding={0} aria-label={useTranslations('common')('menu')} className="
        h-(--anchor-height) w-max max-w-(--available-width) min-w-72 rounded-none p-0
      ">
        <MenuPanel key={opened} programs={shown} current={current} here={here} area={opened === SEARCH ? null : opened} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
