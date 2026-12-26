'use client';
import { cn } from 'cn';
import { ChevronRightIcon, HouseIcon, SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import { iconName, MENU_ICONS } from '@/common/menu/icons';
import { SideBar, SideBarItem } from '@/common/menu/SideBar';
import { parseTab } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { openTarget, useTabs } from '@/common/navigation/tabs';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/common/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import type { Program } from '@/modules/platform/types';
import { buildTree, searchPrograms } from './menu-tree';
import { isBuilt } from './routes';
import { trialPrograms } from './trial/screens';

const SEARCH = 'SEARCH';
const SELECTED = 'bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground';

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
      end={id !== SEARCH && <ChevronRightIcon aria-hidden className="transition-transform group-aria-expanded/area:rotate-180 max-md:hidden" />}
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
        <Panel key={opened} programs={shown} current={current} here={here} area={opened === SEARCH ? null : opened} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

/** Groups and screens have an icon only when an administrator chose one. */
function Chosen({ icon }: { icon?: string | null }) {
  const Icon = icon ? MENU_ICONS[icon] : undefined;
  return Icon ? <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : null;
}

/** `area` is the one to show; null shows all. A search always looks in all. */
function Panel({ programs, current, here, area: wanted, onDone }: { programs: Program[]; current?: Program; here: string; area: string | null; onDone: () => void }) {
  const t = useTranslations();
  const nav = useNavigate();
  const { tabs } = useTabs();
  const [text, setText] = useState('');
  const searching = text.trim() !== '';
  const found = searchPrograms(programs, text);
  const areas = buildTree(found).filter((area) => searching || wanted === null || wanted === area.code);
  const target = (code: string) => openTarget(tabs, code, here);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, a')];
    stops[stops.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div className="border-b border-border p-2">
        <InputGroup>
          <InputGroupAddon><SearchIcon aria-hidden /></InputGroupAddon>
          <InputGroupInput type="search" autoFocus maxLength={100} data-testid="menu-search" aria-label={t('shell.searchMenu')} placeholder={t('shell.searchMenu')}
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !searching || !found[0]) return;
              nav.push(target(found[0].code));
              onDone();
            }} />
        </InputGroup>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {areas.map((area) => (
          <section key={area.code} aria-label={area.name} className="border-b border-border last:border-b-0">
            {(searching || wanted === null) && <h2 className="px-4 pt-3 font-semibold">{area.name}</h2>}
            <div className="flex flex-wrap">
              {area.groups.map((group) => (
                <div key={group.code} className="w-64 p-2">
                  <h3 className="mx-2 my-1.5 flex items-center gap-2 border-l-3 border-primary pl-2 font-medium"><Chosen icon={group.icon} />{group.name}</h3>
                  {group.programs.map((p) => (
                    <AppLink key={p.code} href={target(p.code)} onClick={onDone} data-testid={`menu-${p.code}`} aria-current={p === current ? 'page' : undefined}
                      className={cn(`
                        flex items-center gap-2 rounded-md px-2 py-1.5
                        focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                      `, p === current ? SELECTED : 'hover:bg-muted', p !== current && !isBuilt(p.code) && 'text-muted-foreground')}><Chosen icon={p.icon} />{p.name}</AppLink>
                  ))}
                </div>
              ))}
            </div>
          </section>
        ))}
        {areas.length === 0 && <p role="status" className="p-4 text-muted-foreground">{t('common.nothingFound')}</p>}
      </div>
    </div>
  );
}
