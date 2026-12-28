'use client';
import { ChevronRightIcon, SlidersHorizontalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { Section } from '@/common/components/Section';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { withSetup } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useCanSetUp } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { BackupPanel } from './BackupPanel';
import { FileAndBackups } from './FileAndBackups';
import { OptionChoice } from './OptionChoice';
import { useOptions } from './hooks';
import { isChoice, type Option } from './types';

/** What the company sets for all its users, by subject (settings.md). A choice counts at once, for everybody. */
export function OptionsScreen({ search, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations();
  const errorText = useErrorText();
  const { data, error, refetch } = useOptions();
  const canSetUp = useCanSetUp();
  const mayChange = can('option:write');
  const panel = useRecordPanel('ADM_SYS_OPT', search);
  if (!data) {
    return error == null ? <Loading />
      : <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{errorText.message(error)}</Notice>;
  }
  return (
    <ListWithPanel panel={panel} record={<BackupPanel panel={panel} mayChange={mayChange} />}>
      <div className="mx-auto grid w-full max-w-3xl gap-4">
        <p className="text-muted-foreground">{t(mayChange ? 'option.intro' : 'option.readOnly')}</p>
        {data.data.map(({ place, label, options }) => (
          <Section key={place} title={label} action={options.some((option) => !isChoice(option)) && canSetUp(place) && (
            <Button variant="outline" size="sm" data-testid={`action-set-up-${place}`} nativeButton={false} render={<AppLink href={place + withSetup('', true)} />}><SlidersHorizontalIcon aria-hidden />{t('common.setUpScreen')}</Button>
          )}>
            {options.filter(isChoice).map((option) => <OptionRow key={option.name} place={place} option={option} disabled={!mayChange} />)}
          </Section>
        ))}
        <FileAndBackups panel={panel} mayChange={mayChange} />
      </div>
    </ListWithPanel>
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
