'use client';
import { ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import type { Option } from '../types';
import { OptionChoice } from './OptionChoice';

/** An option of the company, and below it the screens that can have a value of their own. */
export function OptionRow({ place, option, disabled }: { place: string; option: Option; disabled: boolean }) {
  const t = useTranslations('option');
  const { screens } = option;
  const differ = screens.filter(({ value }) => value !== null).length;
  return (
    <div className="grid gap-3">
      <OptionChoice place={place} option={option} label={option.label} help={option.help} value={option.value} follows={{ text: t('product'), value: option.initial }} disabled={disabled} />
      {screens.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger data-testid={`screens-${option.name}`} className="
            group flex items-center gap-1 rounded-sm text-muted-foreground
            hover:text-foreground
          ">
            <ChevronRightIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-90" />
            {t('usedBy', { screens: screens.length, differ })}
          </CollapsibleTrigger>
          <CollapsibleContent className="grid gap-3 border-l border-border pt-3 pl-4">
            {screens.map(({ code, name, value }) => (
              <OptionChoice key={code} place={code} option={option} label={name} value={value} follows={{ text: t('allScreens'), value: option.value ?? option.initial }} disabled={disabled} />
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
