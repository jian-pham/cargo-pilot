'use client';
import { ArrowLeftToLineIcon, ArrowRightToLineIcon, CopyPlusIcon, CopyXIcon, RefreshCwIcon, SquareXIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Tab } from '@/common/navigation/tabs';
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator } from '@/common/ui/context-menu';

type Props = { tab: Tab; all: Tab[]; onCopy: () => void; onAct: (action: 'close' | 'refresh', tabs: Tab[]) => void };

/** What the right button on a tab offers. `all` are the open ones, in their order. */
export function TabMenu({ tab, all, onCopy, onAct }: Props) {
  const t = useTranslations('tabs');
  const index = all.indexOf(tab);
  const others = all.filter((other) => other !== tab);
  return (
    <ContextMenuContent className="w-56">
      <ContextMenuItem data-testid="action-refresh" onClick={() => onAct('refresh', [tab])}><RefreshCwIcon aria-hidden />{t('refresh')}</ContextMenuItem>
      <ContextMenuItem data-testid="action-duplicate" onClick={onCopy}><CopyPlusIcon aria-hidden />{t('duplicate')}</ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem data-testid="action-close" onClick={() => onAct('close', [tab])}><XIcon aria-hidden />{t('close')}</ContextMenuItem>
      <ContextMenuItem data-testid="action-close-others" disabled={!others.length} onClick={() => onAct('close', others)}><CopyXIcon aria-hidden />{t('closeOthers')}</ContextMenuItem>
      <ContextMenuItem data-testid="action-close-left" disabled={index === 0} onClick={() => onAct('close', all.slice(0, index))}>
        <ArrowLeftToLineIcon aria-hidden />{t('closeLeft')}
      </ContextMenuItem>
      <ContextMenuItem data-testid="action-close-right" disabled={index === all.length - 1} onClick={() => onAct('close', all.slice(index + 1))}>
        <ArrowRightToLineIcon aria-hidden />{t('closeRight')}
      </ContextMenuItem>
      <ContextMenuItem data-testid="action-close-all" onClick={() => onAct('close', all)}><SquareXIcon aria-hidden />{t('closeAll')}</ContextMenuItem>
    </ContextMenuContent>
  );
}
