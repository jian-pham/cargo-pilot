'use client';
import { GripVerticalIcon } from 'lucide-react';
import type { DragEvent, ReactNode } from 'react';
import { cn } from 'cn';

/** What a place needs so that something can be dropped on it. */
type DropTarget = { onDragOver?: (e: DragEvent) => void; onDrop?: (e: DragEvent) => void };

/** Only while it `takes` what is dragged: the browser shows that nothing can be dropped elsewhere. */
export const dropTarget = (takes: boolean, drop: () => void): DropTarget => (takes ? {
  onDragOver: (e) => e.preventDefault(),
  onDrop: (e) => { e.preventDefault(); drop(); },
} : {});

type Props = { testId: string; /** It is the one that is dragged now. */ dragged: boolean; onDrag: (dragged: boolean) => void; target: DropTarget; children: ReactNode };

/** A line of a list whose order is changed by dragging. */
export function DraggedLine({ testId, dragged, onDrag, target, children }: Props) {
  return (
    <li data-testid={testId} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; onDrag(true); }} onDragEnd={() => onDrag(false)} {...target}
      className={cn('flex items-center gap-1 rounded-md border border-border bg-card pl-1', dragged && 'opacity-50')}>
      <GripVerticalIcon aria-hidden className="size-4 shrink-0 cursor-grab text-muted-foreground" />
      {children}
    </li>
  );
}
