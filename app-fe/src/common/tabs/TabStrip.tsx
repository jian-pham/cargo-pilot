'use client';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type DragEvent, type KeyboardEvent, memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppLink, useNavigate } from '@/common/navigation/links';
import type { Tab } from '@/common/navigation/tabs';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import { ContextMenu, ContextMenuTrigger } from '@/common/ui/context-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/common/ui/tooltip';
import { TabMenu } from './TabMenu';

type Shown = { tab: Tab; id: string; title: string; active: boolean };
type Actions = { onCopy: (tab: Tab) => void; onAct: (action: 'close' | 'refresh', tabs: Tab[]) => void; onMove: (key: string, to: number) => void };
type Props = Actions & { tabs: Shown[] };
/** What a tab calls. Always the same object, so that going to another tab draws only the two that change. */
type Hands = Actions & { onDrag: (key: string | null) => void };

/**
 * The open tabs, all of one width as in a browser: a long title is cut, and shown whole under the mouse. They are moved by
 * dragging, or with Ctrl+Shift+Left and Right; the right button opens what else can be done.
 */
export function TabStrip({ tabs, onCopy, onAct, onMove }: Props) {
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
  /** Where a line shows that the dragged tab will stand. The tabs stay as they are until it is dropped. */
  const [gap, setGap] = useState<number | null>(null);

  /** Before which tab the dragged one would stand, or after the last one; null where it stands already. */
  function gapAt({ clientX }: DragEvent) {
    const from = tabs.findIndex(({ tab }) => tab.key === dragged);
    const gap = [...strip.current!.children].filter((one) => { const { left, width } = one.getBoundingClientRect(); return clientX > left + width / 2; }).length;
    return gap === from || gap === from + 1 ? null : { gap, to: gap > from ? gap - 1 : gap };
  }

  function over(event: DragEvent) {
    if (!dragged) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setGap(gapAt(event)?.gap ?? null);
  }

  function drop(event: DragEvent) {
    if (!dragged) return;
    event.preventDefault();
    const place = gapAt(event);
    setGap(null);
    if (place) onMove(dragged, place.to);
  }

  const latest = useRef({ onAct, onCopy, onMove });
  useLayoutEffect(() => { latest.current = { onAct, onCopy, onMove }; });
  const [hands] = useState<Hands>(() => ({
    onAct: (...what) => latest.current.onAct(...what),
    onCopy: (tab) => latest.current.onCopy(tab),
    onMove: (key, to) => latest.current.onMove(key, to),
    onDrag: (key) => { setDragged(key); if (key === null) setGap(null); },
  }));

  return (
    <TooltipProvider delay={600}>
      <div ref={strip} role="tablist" onDragOver={over} onDrop={drop} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGap(null); }}
        className="flex shrink-0 scrollbar-thin overflow-x-auto border-b border-border bg-sunken">
        {tabs.map(({ tab, id, title, active }, index) => (
          <StripTab key={tab.key} tab={tab} id={id} title={title} active={active} index={index} hands={hands} isDragging={dragged !== null} isDragged={dragged === tab.key}
            drop={gap === index ? 'before' : gap === tabs.length && index === gap - 1 ? 'after' : undefined} />
        ))}
      </div>
    </TooltipProvider>
  );
}

type StripTabProps = Shown & { index: number; hands: Hands; isDragging: boolean; isDragged: boolean; drop: 'before' | 'after' | undefined };

const StripTab = memo(function StripTab({ tab, id, title, active, index, hands, isDragging, isDragged, drop }: StripTabProps) {
  const t = useTranslations('tabs');
  function move(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || !event.ctrlKey || !event.shiftKey) return;
    event.preventDefault();
    hands.onMove(tab.key, index + step);
  }
  return (
    <ContextMenu>
      <ContextMenuTrigger render={(
        <div draggable data-active={active} onDragStart={(e) => { hands.onDrag(tab.key); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => hands.onDrag(null)}
          data-drop={drop}
          className={cn(`
            relative flex h-9 w-48 shrink-0 items-center border-r border-border transition-colors duration-200
            before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-current before:transition-transform before:duration-200
            before:ease-out
            after:absolute after:inset-y-0 after:hidden after:w-0.5 after:bg-primary
            data-[drop=after]:after:right-0 data-[drop=after]:after:block
            data-[drop=before]:after:left-0 data-[drop=before]:after:block
            motion-reduce:transition-none
            motion-reduce:before:transition-none
          `, active
            ? 'bg-background text-selected-foreground'
            : 'text-muted-foreground before:scale-x-0 hover:bg-accent hover:text-foreground', isDragged && 'opacity-50')} />
      )}>
        <Tooltip disabled={isDragging}>
          <TooltipTrigger render={(
            <AppLink role="tab" draggable={false} aria-selected={active} href={tab.path + tab.search} data-testid={`tab-${id || 'HOME'}`} onKeyDown={move} className="
              min-w-0 flex-1 truncate py-2 pr-1 pl-3 font-medium
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
            ">{title}</AppLink>
          )} />
          <TooltipContent side="bottom" className="wrap-anywhere">{title}</TooltipContent>
        </Tooltip>
        <Button variant="ghost" size="icon-xs" className="mr-1" aria-label={t('closeTab', { name: title })} onClick={() => hands.onAct('close', [tab])}><XIcon aria-hidden /></Button>
      </ContextMenuTrigger>
      <TabMenu tab={tab} onAct={hands.onAct} onCopy={() => hands.onCopy(tab)} />
    </ContextMenu>
  );
});
