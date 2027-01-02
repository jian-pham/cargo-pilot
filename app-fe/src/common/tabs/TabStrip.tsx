'use client';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type DragEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { AppLink, useNavigate } from '@/common/navigation/links';
import type { Tab } from '@/common/navigation/tabs';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { ContextMenu, ContextMenuTrigger } from '@/common/ui/context-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/common/ui/tooltip';
import { TabMenu } from './TabMenu';

type Shown = { tab: Tab; id: string; title: string; active: boolean };
type Props = { tabs: Shown[]; onCopy: (tab: Tab) => void; onAct: (action: 'close' | 'refresh', tabs: Tab[]) => void; onMove: (key: string, to: number) => void };

/**
 * The open tabs, all of one width as in a browser: a long title is cut, and shown whole under the mouse. They are moved by
 * dragging, or with Ctrl+Shift+Left and Right; the right button opens what else can be done.
 */
export function TabStrip({ tabs, onCopy, onAct, onMove }: Props) {
  const t = useTranslations('tabs');
  const nav = useNavigate();
  const here = tabs.findIndex(({ active }) => active);
  const go = (step: number) => { const next = tabs.at((here + step) % tabs.length)?.tab; if (next) nav.push(next.path + next.search); };
  useShortcuts(here < 0 ? {} : {
    'tab.next': () => go(1),
    'tab.previous': () => go(-1),
    'tab.refresh': () => onAct('refresh', [tabs[here]!.tab]),
    'tab.close': () => onAct('close', [tabs[here]!.tab]),
  });
  const strip = useRef<HTMLDivElement>(null);
  const shown = tabs[here]?.tab.key;
  // The tab that is shown is always in sight, also after the window became narrower.
  useEffect(() => {
    const box = strip.current;
    if (!box || !shown) return;
    const observer = new ResizeObserver(() => box.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    observer.observe(box);
    return () => observer.disconnect();
  }, [shown]);
  const [dragged, setDragged] = useState<string | null>(null);
  const all = tabs.map(({ tab }) => tab);

  function over(event: DragEvent, to: number) {
    const from = tabs.findIndex(({ tab }) => tab.key === dragged);
    if (from < 0) return;
    event.preventDefault();
    // Only past the middle, as in a browser.
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const beyond = event.clientX > left + width / 2;
    if (from !== to && beyond === from < to) onMove(dragged!, to);
  }

  function key(event: KeyboardEvent, tab: Tab, index: number) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || !event.ctrlKey || !event.shiftKey) return;
    event.preventDefault();
    onMove(tab.key, index + step);
  }

  return (
    <TooltipProvider delay={600}>
      <div ref={strip} role="tablist" className="flex shrink-0 scrollbar-thin overflow-x-auto border-b border-border bg-sunken">
        {tabs.map(({ tab, id, title, active }, index) => (
          <ContextMenu key={tab.key}>
            <ContextMenuTrigger render={(
              <div draggable data-active={active} onDragStart={(e) => { setDragged(tab.key); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDragged(null)}
                onDragOver={(e) => over(e, index)} onDrop={(e) => { if (dragged) e.preventDefault(); }}
                className={cn(`
                  relative flex h-9 w-48 shrink-0 items-center border-r border-border transition-colors duration-200
                  before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-current before:transition-transform
                  before:duration-200 before:ease-out
                  motion-reduce:transition-none
                  motion-reduce:before:transition-none
                `, active
                  ? 'bg-background text-selected-foreground'
                  : 'text-muted-foreground before:scale-x-0 hover:bg-accent hover:text-foreground', dragged === tab.key && 'opacity-50')} />
            )}>
              <Tooltip disabled={dragged !== null}>
                <TooltipTrigger render={(
                  <AppLink role="tab" draggable={false} aria-selected={active} href={tab.path + tab.search} data-testid={`tab-${id || 'HOME'}`} onKeyDown={(e) => key(e, tab, index)} className="
                    min-w-0 flex-1 truncate py-2 pr-1 pl-3 font-medium
                    focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                  ">{title}</AppLink>
                )} />
                <TooltipContent side="bottom" className="wrap-anywhere">{title}</TooltipContent>
              </Tooltip>
              <Button variant="ghost" size="icon-xs" className="mr-1" aria-label={t('closeTab', { name: title })} onClick={() => onAct('close', [tab])}><XIcon aria-hidden /></Button>
            </ContextMenuTrigger>
            <TabMenu tab={tab} all={all} onAct={onAct} onCopy={() => onCopy(tab)} />
          </ContextMenu>
        ))}
      </div>
    </TooltipProvider>
  );
}
