'use client';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useRef, useState } from 'react';
import { plain } from '@/common/menu/tree';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import { type Common, Labelled, type Option, useLabelled } from './labelled';

/** Something that is only opened, and holds what can be chosen. */
export type Branch = Option & { options: Option[] };

/** One choice out of a tree of two levels, such as a group in its area. It can be searched, with or without accents. */
export function TreeInput({ label, className, disabled, branches }: Common & { branches: Branch[] }) {
  const { field, error, control } = useLabelled<string>();
  const t = useTranslations('common');
  const { value } = field.state;
  const [shown, setShown] = useState(false);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const tree = useRef<HTMLDivElement>(null);
  const home = branches.find(({ options }) => options.some((option) => option.value === value));
  const chosen = home?.options.find((option) => option.value === value);

  const words = plain(search).split(/\s+/).filter(Boolean);
  const matches = (...texts: string[]) => { const text = plain(texts.join(' ')); return words.every((word) => text.includes(word)); };
  const found = words.length === 0 ? branches : branches
    .map((branch) => ({ ...branch, options: branch.options.filter((option) => matches(branch.label, option.label)) }))
    .filter(({ options }) => options.length > 0);
  const isOpen = (branch: Branch) => words.length > 0 || open.has(branch.value);

  const show = (next: boolean) => {
    if (next) { setSearch(''); setOpen(new Set(home ? [home.value] : [])); } else field.handleBlur();
    setShown(next);
  };
  const flip = (branch: Branch) => setOpen((now) => { const next = new Set(now); if (!next.delete(branch.value)) next.add(branch.value); return next; });
  const choose = (option: Option) => { field.handleChange(option.value); show(false); };

  const lines = () => [...tree.current?.querySelectorAll<HTMLElement>('[role=treeitem]') ?? []];
  /** The keys of a tree: up and down, right opens or goes in, left closes or goes out. */
  const onKey = (e: KeyboardEvent<HTMLElement>, branch: Branch, option?: Option) => {
    const all = lines();
    const at = all.indexOf(e.currentTarget);
    const go = (to: number) => all[to]?.focus();
    const actions: Record<string, () => void> = {
      ArrowDown: () => go(at + 1),
      ArrowUp: () => (at === 0 ? tree.current?.parentElement?.querySelector('input')?.focus() : go(at - 1)),
      Home: () => go(0),
      End: () => go(all.length - 1),
      ArrowRight: () => { if (option) return; if (isOpen(branch)) go(at + 1); else flip(branch); },
      ArrowLeft: () => {
        if (option) go(all.findIndex((line) => line.dataset.value === `branch-${branch.value}`));
        else if (open.has(branch.value)) flip(branch);
      },
      Enter: () => (option ? choose(option) : flip(branch)),
      ' ': () => (option ? choose(option) : flip(branch)),
    };
    const action = actions[e.key];
    if (action) { e.preventDefault(); action(); }
  };
  const line = 'flex w-full cursor-default items-center gap-1.5 rounded-md py-1.5 pr-2 text-sm outline-none select-none hover:bg-accent focus:bg-accent focus:text-accent-foreground';

  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Popover open={shown} onOpenChange={show}>
        <PopoverTrigger render={<Button variant="outline" {...control} disabled={disabled} className={cn(`
          w-full justify-between font-normal
        `, !value && `text-muted-foreground`)} />}>
          <span className="truncate">{chosen ? `${home!.label} › ${chosen.label}` : value || t('choose')}</span>
          <ChevronDownIcon aria-hidden className="text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--anchor-width) min-w-64 gap-1.5 p-1.5">
          <Input type="search" autoComplete="off" value={search} aria-label={t('search')} placeholder={t('search')} data-testid={`search-${field.name}`} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); lines()[0]?.focus(); }
              // With one match left there is nothing to go through.
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); const all = found.flatMap(({ options }) => options); if (words.length && all.length === 1) choose(all[0]!); }
            }} />
          {found.length === 0 && <p className="px-2 py-1.5 text-muted-foreground">{t('nothingFound')}</p>}
          <div ref={tree} role="tree" aria-label={label} className="max-h-72 overflow-auto">
            {found.map((branch) => (
              <div key={branch.value} role="none">
                <div role="treeitem" tabIndex={-1} aria-level={1} aria-expanded={isOpen(branch)} aria-selected={false} data-value={`branch-${branch.value}`} data-testid={`branch-${branch.value}`}
                  className={cn(line, 'pl-1.5 font-medium')} onClick={() => flip(branch)} onKeyDown={(e) => onKey(e, branch)}>
                  <ChevronRightIcon aria-hidden className={cn('size-4 shrink-0 text-muted-foreground', isOpen(branch) && 'rotate-90')} />
                  <span className="truncate">{branch.label}</span>
                </div>
                {isOpen(branch) && branch.options.map((option) => (
                  <div key={option.value} role="treeitem" tabIndex={-1} aria-level={2} aria-selected={option.value === value} data-testid={`option-${option.value}`}
                    className={cn(line, 'pl-7')} onClick={() => choose(option)} onKeyDown={(e) => onKey(e, branch, option)}>
                    <span className="truncate">{option.label}</span>
                    {option.value === value && <CheckIcon aria-hidden className="ml-auto size-4 shrink-0" />}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </Labelled>
  );
}
