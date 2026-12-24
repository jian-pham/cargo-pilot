'use client';
import { ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { Section } from '@/common/components/Section';
import type { ScreenProps } from '@/common/navigation/screen';
import { Button } from '@/common/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { OptionChoice } from './OptionChoice';
import { useOptions } from './hooks';
import type { Option } from './types';

/** What the company sets for all its users, by subject (settings.md). A choice counts at once, for everybody. */
export function OptionsScreen({ can }: Pick<ScreenProps, 'can'>) {
  const t = useTranslations();
  const errorText = useErrorText();
  const { data, error, refetch } = useOptions();
  const mayChange = can('option:write');
  if (!data) {
    return error == null ? <Loading />
      : <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{errorText.message(error)}</Notice>;
  }
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <p className="text-muted-foreground">{t(mayChange ? 'option.intro' : 'option.readOnly')}</p>
      {data.data.map(({ place, label, options }) => (
        <Section key={place} title={label}>
          {options.map((option) => <OptionRow key={option.name} place={place} option={option} disabled={!mayChange} />)}
        </Section>
      ))}
    </div>
  );
}

function OptionRow({ place, option, disabled }: { place: string; option: Option; disabled: boolean }) {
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
