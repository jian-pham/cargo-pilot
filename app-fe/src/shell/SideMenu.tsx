'use client';
import { cn } from 'cn';
import {
  BoxesIcon, CalculatorIcon, ChartLineIcon, ChevronRightIcon, DatabaseIcon, FolderIcon, HandshakeIcon, HeadsetIcon, HouseIcon, type LucideIcon,
  PanelLeftCloseIcon, PanelLeftOpenIcon, PlaneIcon, SearchIcon, ShieldIcon, ShipIcon, TruckIcon, WarehouseIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactElement, type ReactNode, useRef, useState } from 'react';
import { rememberMenu } from '@/common/components/preferences';
import { parseTab } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { useTabs } from '@/common/navigation/tabs';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/common/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/common/ui/tooltip';
import type { Program } from '@/modules/platform/types';
import { buildTree, searchPrograms } from './menu-tree';
import { isBuilt } from './routes';
import { trialPrograms } from './trial/screens';

/** By the code of the area. One without an icon here gets a folder. */
const ICONS: Record<string, LucideIcon> = {
  SAL: HandshakeIcon, OCE: ShipIcon, AIR: PlaneIcon, IVT: BoxesIcon, WHS: WarehouseIcon, TRP: TruckIcon, SUP: HeadsetIcon, ACC: CalculatorIcon,
  PFM: ChartLineIcon, MDM: DatabaseIcon, ADM: ShieldIcon,
};

const SEARCH = 'SEARCH';
const SELECTED = 'bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground';

/** A narrow window has no room for the names, so there the menu is small whatever was chosen. */
const NAME = 'min-w-0 flex-1 truncate text-left max-md:hidden';

/**
 * The areas at the side, with their names or as icons only. An area opens a panel over the screen, with a column for each of its
 * groups, and choosing a screen closes it again; see 02-design/menu.md.
 */
export function SideMenu({ programs, path, initialWide }: { programs: Program[]; path: string; initialWide: boolean }) {
  const t = useTranslations('shell');
  const [wide, setWide] = useState(initialWide);
  const [open, setOpen] = useState(false);
  // What opened the panel last. It stays when the panel closes, so the focus finds its way back.
  const [opened, setOpened] = useState(SEARCH);
  const nav = useRef<HTMLElement>(null);
  const all = [...programs, ...trialPrograms];
  useShortcuts([{ keys: 'mod+k', name: t('searchMenu'), run: () => { setOpened(SEARCH); setOpen(true); } }]);
  const code = parseTab(path)?.code;
  const current = all.find((p) => p.code === code);
  const row = cn('h-9 w-full shrink-0 gap-3 px-2.5 font-normal', wide ? 'justify-start max-md:justify-center' : 'justify-center');

  const opener = (id: string, name: string, icon: ReactNode, selected = false) => (
    <Hint key={id} name={name} off={wide} trigger={(
      <PopoverTrigger id={`menu-${id}`} render={(
        <Button variant="ghost" aria-label={name} data-testid={id === SEARCH ? 'action-menu-search' : `area-${id}`}
          className={cn('group/area text-muted-foreground', row, selected && SELECTED)}>
          {icon}
          {wide && <span className={NAME}>{name}</span>}
          {wide && id !== SEARCH && <ChevronRightIcon aria-hidden className="
            transition-transform
            group-aria-expanded/area:rotate-180
            max-md:hidden
          " />}
        </Button>
      )} />
    )} />
  );

  const resize = () => {
    setWide(!wide);
    rememberMenu(!wide);
  };
  const resizeName = t(wide ? 'collapseMenu' : 'expandMenu');

  return (
    <Popover open={open} triggerId={`menu-${opened}`} onOpenChange={(next, { trigger }) => {
      setOpen(next);
      if (next && trigger) setOpened(trigger.id.slice('menu-'.length));
    }}>
      <TooltipProvider delay={300}>
        <nav ref={nav} aria-label={t('menu')} className={cn(`
          flex min-h-0 flex-col gap-1 overflow-x-hidden overflow-y-auto border-r border-border bg-sunken px-1.5 py-2
        `, wide ? 'w-12 md:w-60' : 'w-12')}>
          {opener(SEARCH, t('searchMenu'), <SearchIcon aria-hidden />)}
          <Hint name={t('home')} off={wide} trigger={(
            <AppLink href="" aria-label={t('home')} aria-current={path === '' ? 'page' : undefined} data-testid="menu-HOME" className={cn(`
              flex items-center rounded-lg border border-transparent
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
            `, row, path === '' ? SELECTED : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              <HouseIcon aria-hidden className="size-4 shrink-0" />
              {wide && <span className={NAME}>{t('home')}</span>}
            </AppLink>
          )} />
          {buildTree(all).map((area) => {
            const Icon = ICONS[area.code] ?? FolderIcon;
            return opener(area.code, area.name, <Icon aria-hidden />, area.code === current?.area.code);
          })}
          <Hint name={resizeName} off={wide} trigger={(
            <Button variant="ghost" aria-label={resizeName} data-testid="action-menu-resize" onClick={resize}
              className={cn('mt-auto text-muted-foreground max-md:hidden', row)}>
              {wide ? <PanelLeftCloseIcon aria-hidden /> : <PanelLeftOpenIcon aria-hidden />}
              {wide && <span className={NAME}>{resizeName}</span>}
            </Button>
          )} />
        </nav>
      </TooltipProvider>
      <PopoverContent anchor={nav} side="right" align="start" sideOffset={0} collisionPadding={0} aria-label={t('menu')} className="
        h-(--anchor-height) w-max max-w-(--available-width) min-w-72 rounded-none p-0
      ">
        <Panel key={opened} programs={all} current={current} area={opened === SEARCH ? null : opened} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

/** The name beside an icon. `off` when the name is on the screen already. */
function Hint({ name, off, trigger }: { name: string; off: boolean; trigger: ReactElement }) {
  return <Tooltip disabled={off}><TooltipTrigger render={trigger} /><TooltipContent side="right">{name}</TooltipContent></Tooltip>;
}

/** `area` is the one to show; null shows all. A search always looks in all. */
function Panel({ programs, current, area: wanted, onDone }: { programs: Program[]; current?: Program; area: string | null; onDone: () => void }) {
  const t = useTranslations();
  const nav = useNavigate();
  const { tabs } = useTabs();
  const [text, setText] = useState('');
  const searching = text.trim() !== '';
  const found = searchPrograms(programs, text);
  const areas = buildTree(found).filter((area) => searching || wanted === null || wanted === area.code);
  // The menu leads back to an open tab as it was left.
  const target = (code: string) => code + (tabs.find((tab) => tab.path === code)?.search ?? '');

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
                  <h3 className="mx-2 my-1.5 border-l-3 border-primary pl-2 font-medium">{group.name}</h3>
                  {group.programs.map((p) => (
                    <AppLink key={p.code} href={target(p.code)} onClick={onDone} data-testid={`menu-${p.code}`} aria-current={p === current ? 'page' : undefined}
                      className={cn(`
                        block rounded-md px-2 py-1.5
                        focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                      `, p === current ? SELECTED : 'hover:bg-muted', p !== current && !isBuilt(p.code) && 'text-muted-foreground')}>{p.name}</AppLink>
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
