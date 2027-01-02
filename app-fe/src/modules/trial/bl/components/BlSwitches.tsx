'use client';
import { ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { DemoSwitches } from '../../order/components/DemoSwitches';
import { useBlOptions } from '../hooks';

/** The options to try, folded away above the page: it needs the whole width. */
export function BlSwitches({ children }: { children: ReactNode }) {
  const t = useTranslations('demoBl');
  return (
    <Collapsible className="grid grid-cols-1 gap-3">
      <CollapsibleTrigger data-testid="action-options" className="
        group flex w-fit items-center gap-1 rounded-sm text-muted-foreground
        hover:text-foreground
      ">
        <ChevronRightIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-90" />{t('tryOptions')}
      </CollapsibleTrigger>
      <CollapsibleContent className="grid grid-cols-1 gap-4"><DemoSwitches query={useBlOptions()} wide />{children}</CollapsibleContent>
    </Collapsible>
  );
}
