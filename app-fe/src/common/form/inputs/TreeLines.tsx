'use client';
import { cn } from 'cn';
import { CheckIcon, ChevronRightIcon } from 'lucide-react';
import type { KeyboardEvent, RefObject } from 'react';
import type { Branch } from './branches';
import type { Option } from '../labelled';

type Props = {
  /** Holds the lines, for the search box that stands before it in the same element. */
  ref: RefObject<HTMLDivElement | null>;
  label: string;
  branches: Branch[];
  /** While something is searched all branches are open. */
  searching: boolean;
  /** The values of those that are open otherwise. */
  open: ReadonlySet<string>;
  value: string;
  onFlip: (branch: Branch) => void;
  onChoose: (option: Option) => void;
};

const LINE = 'flex w-full cursor-default items-center gap-1.5 rounded-md py-1.5 pr-2 text-sm outline-none select-none hover:bg-accent focus:bg-accent focus:text-accent-foreground';

export const linesIn = (tree: HTMLElement | null) => [...tree?.querySelectorAll<HTMLElement>('[role=treeitem]') ?? []];

/** The lines of a tree of two levels, to go through with the keyboard or the mouse. */
export function TreeLines({ ref, label, branches, searching, open, value, onFlip, onChoose }: Props) {
  const isOpen = (branch: Branch) => searching || open.has(branch.value);

  /** The keys of a tree: up and down, right opens or goes in, left closes or goes out. */
  const onKey = (e: KeyboardEvent<HTMLElement>, branch: Branch, option?: Option) => {
    const all = linesIn(ref.current);
    const at = all.indexOf(e.currentTarget);
    const go = (to: number) => all[to]?.focus();
    const actions: Record<string, () => void> = {
      ArrowDown: () => go(at + 1),
      ArrowUp: () => (at === 0 ? ref.current?.parentElement?.querySelector('input')?.focus() : go(at - 1)),
      Home: () => go(0),
      End: () => go(all.length - 1),
      ArrowRight: () => { if (option) return; if (isOpen(branch)) go(at + 1); else onFlip(branch); },
      ArrowLeft: () => {
        if (option) go(all.findIndex((line) => line.dataset.value === `branch-${branch.value}`));
        else if (open.has(branch.value)) onFlip(branch);
      },
      Enter: () => (option ? onChoose(option) : onFlip(branch)),
      ' ': () => (option ? onChoose(option) : onFlip(branch)),
    };
    const action = actions[e.key];
    if (action) { e.preventDefault(); action(); }
  };

  return (
    <div ref={ref} role="tree" aria-label={label} className="max-h-72 overflow-auto">
      {branches.map((branch) => (
        <div key={branch.value} role="none">
          <div role="treeitem" tabIndex={-1} aria-level={1} aria-expanded={isOpen(branch)} aria-selected={false} data-value={`branch-${branch.value}`} data-testid={`branch-${branch.value}`}
            className={cn(LINE, 'pl-1.5 font-medium')} onClick={() => onFlip(branch)} onKeyDown={(e) => onKey(e, branch)}>
            <ChevronRightIcon aria-hidden className={cn('size-4 shrink-0 text-muted-foreground', isOpen(branch) && 'rotate-90')} />
            <span className="truncate">{branch.label}</span>
          </div>
          {isOpen(branch) && branch.options.map((option) => (
            <div key={option.value} role="treeitem" tabIndex={-1} aria-level={2} aria-selected={option.value === value} data-testid={`option-${option.value}`}
              className={cn(LINE, 'pl-7')} onClick={() => onChoose(option)} onKeyDown={(e) => onKey(e, branch, option)}>
              <span className="truncate">{option.label}</span>
              {option.value === value && <CheckIcon aria-hidden className="ml-auto size-4 shrink-0" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
