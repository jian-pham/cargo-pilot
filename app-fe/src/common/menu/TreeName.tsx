'use client';
import { cn } from 'cn';
import { ChevronRightIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/common/ui/button';
import { iconName, MENU_ICONS } from './icons';
import { nameIn } from './names';
import type { Row } from './tree';
import type { MenuNode } from './types';

/** The name of an area, a group or a screen, as deep as it stands in the tree, with the button that opens what is below it. */
export function TreeName({ row: { node, depth, children, open }, muted, onFlip }: { row: Row; muted?: boolean; onFlip: (node: MenuNode) => void }) {
  const t = useTranslations('menuEditor');
  const name = nameIn(node, useLocale());
  const Icon = node.kind === 'AREA' ? MENU_ICONS[iconName(node.code, node.icon)] : null;
  return (
    <span className={cn('flex items-center gap-1', depth === 1 && 'pl-6', depth === 2 && 'pl-12')}>
      {children > 0
        ? (
          <Button variant="ghost" size="icon-xs" aria-expanded={open} aria-label={t(open ? 'fold' : 'unfold', { name })} data-testid={`fold-${node.code}`} onClick={() => onFlip(node)}>
            <ChevronRightIcon aria-hidden className={open ? 'rotate-90' : undefined} />
          </Button>
        ) : <span className="w-6 shrink-0" />}
      {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
      <span className={cn('truncate', node.kind !== 'PROGRAM' && 'font-medium', muted && 'text-muted-foreground')}>{name}</span>
    </span>
  );
}
