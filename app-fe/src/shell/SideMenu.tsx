'use client';
import { cn } from 'cn';
import { ChevronRightIcon, DatabaseIcon, FolderIcon, HouseIcon, type LucideIcon, SearchIcon, ShieldIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactElement, type ReactNode, useState } from 'react';
import { parseTab } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { useTabs } from '@/common/navigation/tabs';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/common/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/common/ui/tooltip';
import type { Program } from '@/modules/platform/types';
import { buildTree, searchPrograms } from './menu-tree';
import { trialPrograms } from './trial/screens';

/** By the code of the area. One without an icon here gets a folder. */
const ICONS: Record<string, LucideIcon> = { MASTER: DatabaseIcon, ADM: ShieldIcon };

const SEARCH = 'SEARCH';
const SELECTED = 'bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground';

/**
 * A strip of icons that never widens. An icon opens the tree over the screen, and choosing a screen closes it again.
 * The levels are area, group and screen; see 02-design/menu.md.
 */
export function SideMenu({ programs, path }: { programs: Program[]; path: string }) {
  const t = useTranslations('shell');
  const [open, setOpen] = useState(false);
  // The icon that opened the tree last. It stays when the tree closes, so the focus finds its way back.
  const [opened, setOpened] = useState(SEARCH);
  const all = [...programs, ...trialPrograms];
  useShortcuts([{ keys: 'mod+k', name: t('searchMenu'), run: () => { setOpened(SEARCH); setOpen(true); } }]);
  const code = parseTab(path)?.code;
  const current = all.find((p) => p.code === code);

  const opener = (id: string, name: string, icon: ReactNode, selected = false) => (
    <Hint key={id} name={name} trigger={(
      <PopoverTrigger id={`menu-${id}`} render={(
        <Button variant="ghost" size="icon-lg" aria-label={name} data-testid={id === SEARCH ? 'action-menu-search' : `area-${id}`}
          className={cn('text-muted-foreground', selected && SELECTED)}>{icon}</Button>
      )} />
    )} />
  );

  return (
    <Popover open={open} triggerId={`menu-${opened}`} onOpenChange={(next, { trigger }) => {
      setOpen(next);
      if (next && trigger) setOpened(trigger.id.slice('menu-'.length));
    }}>
      <TooltipProvider delay={300}>
        <nav aria-label={t('menu')} className="flex flex-col items-center gap-1 overflow-y-auto border-r border-border bg-sunken py-2">
          {opener(SEARCH, t('searchMenu'), <SearchIcon aria-hidden />)}
          <Hint name={t('home')} trigger={(
            <AppLink href="" aria-label={t('home')} aria-current={path === '' ? 'page' : undefined} data-testid="menu-HOME" className={cn(`
              flex size-9 shrink-0 items-center justify-center rounded-lg
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
            `, path === '' ? SELECTED : 'text-muted-foreground hover:bg-muted hover:text-foreground')}><HouseIcon aria-hidden className="
              size-4
            " /></AppLink>
          )} />
          {buildTree(all).map((area) => {
            const Icon = ICONS[area.code] ?? FolderIcon;
            return opener(area.code, area.name, <Icon aria-hidden />, area.code === current?.area.code);
          })}
        </nav>
      </TooltipProvider>
      <PopoverContent side="right" align="start" sideOffset={8} aria-label={t('menu')} className="max-h-(--available-height) w-72 gap-2 p-2">
        <Tree key={opened} programs={all} current={current} area={opened === SEARCH ? null : opened} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function Hint({ name, trigger }: { name: string; trigger: ReactElement }) {
  return <Tooltip><TooltipTrigger render={trigger} /><TooltipContent side="right">{name}</TooltipContent></Tooltip>;
}

/** `area` is the one to unfold; null unfolds everything. */
function Tree({ programs, current, area: wanted, onDone }: { programs: Program[]; current?: Program; area: string | null; onDone: () => void }) {
  const t = useTranslations();
  const nav = useNavigate();
  const { tabs } = useTabs();
  const [text, setText] = useState('');
  const searching = text.trim() !== '';
  const found = searchPrograms(programs, text);
  // The menu leads back to an open tab as it was left.
  const target = (code: string) => code + (tabs.find((tab) => tab.path === code)?.search ?? '');

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, button, a')];
    stops[stops.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
  };

  return (
    <div className="flex min-h-0 flex-col gap-2" onKeyDown={onKeyDown}>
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
      <div className="min-h-0 overflow-y-auto">
        {buildTree(found).map((area) => (
          // A search unfolds what it finds. The key makes the levels start again when it begins or ends.
          <Level key={`${area.code}-${searching}`} name={area.name} open={searching || wanted === null || wanted === area.code} className="
            font-medium
          ">
            {area.groups.map((group) => (
              <Level key={group.code} name={group.name} open className="pl-6 text-muted-foreground">
                {group.programs.map((p) => (
                  <AppLink key={p.code} href={target(p.code)} onClick={onDone} data-testid={`menu-${p.code}`} aria-current={p === current ? 'page' : undefined}
                    className={cn(`
                      block rounded-md py-1.5 pr-2 pl-12
                      focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                    `, p === current ? SELECTED : 'hover:bg-muted')}>{p.name}</AppLink>
                ))}
              </Level>
            ))}
          </Level>
        ))}
        {found.length === 0 && <p role="status" className="p-2 text-muted-foreground">{t('common.nothingFound')}</p>}
      </div>
    </div>
  );
}

function Level({ name, open, className, children }: { name: string; open: boolean; className: string; children: ReactNode }) {
  return (
    <Collapsible defaultOpen={open}>
      <CollapsibleTrigger render={<Button variant="ghost" className={cn(`
        group/level w-full justify-start px-2 font-normal
        aria-expanded:bg-transparent
      `, className)} />}>
        <ChevronRightIcon aria-hidden className="transition-transform group-aria-expanded/level:rotate-90" />{name}
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
