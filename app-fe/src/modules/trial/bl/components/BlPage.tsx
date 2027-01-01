'use client';
import { ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useMemo } from 'react';
import { OptScreen } from '@/common/logic/opts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { DemoSwitches } from '../../order/components/DemoSwitches';
import { useTried } from '../../order/useTried';
import { useBlOptions } from '../hooks';
import { BL_OPTS } from '../opts';

/** A page that follows the switches, which are folded away above it: the page needs the whole width. `kept`: what the record on it was made with counts first. */
export function BlPage({ kept, children }: { kept?: Record<string, string>; children: ReactNode }) {
  const t = useTranslations('demoBl');
  const { tried } = useTried();
  const chosen = useMemo(() => ({ ...tried, ...kept }), [tried, kept]);
  return (
    <div className="grid grid-cols-1 gap-4">
      <Collapsible className="grid grid-cols-1 gap-3">
        <CollapsibleTrigger data-testid="action-options" className="
          group flex w-fit items-center gap-1 rounded-sm text-muted-foreground
          hover:text-foreground
        ">
          <ChevronRightIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-90" />{t('tryOptions')}
        </CollapsibleTrigger>
        <CollapsibleContent><DemoSwitches query={useBlOptions()} wide /></CollapsibleContent>
      </Collapsible>
      <OptScreen sheet={BL_OPTS} chosen={chosen}>{children}</OptScreen>
    </div>
  );
}
