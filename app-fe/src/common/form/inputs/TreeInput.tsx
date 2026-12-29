'use client';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/common/ui/popover';
import { type Branch, foundBranches } from './branches';
import { type Common, Labelled, type Option, useLabelled } from '../labelled';
import { linesIn, TreeLines } from './TreeLines';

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

  const found = foundBranches(branches, search);

  const show = (next: boolean) => {
    if (next) { setSearch(''); setOpen(new Set(home ? [home.value] : [])); } else field.handleBlur();
    setShown(next);
  };
  const flip = (branch: Branch) => setOpen((now) => { const next = new Set(now); if (!next.delete(branch.value)) next.add(branch.value); return next; });
  const choose = (option: Option) => { field.handleChange(option.value); show(false); };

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
              if (e.key === 'ArrowDown') { e.preventDefault(); linesIn(tree.current)[0]?.focus(); }
              // With one match left there is nothing to go through.
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); const all = found?.flatMap(({ options }) => options); if (all?.length === 1) choose(all[0]!); }
            }} />
          {(found ?? branches).length === 0 && <p className="px-2 py-1.5 text-muted-foreground">{t('nothingFound')}</p>}
          <TreeLines ref={tree} label={label} branches={found ?? branches} searching={found !== null} open={open} value={value} onFlip={flip} onChoose={choose} />
        </PopoverContent>
      </Popover>
    </Labelled>
  );
}
