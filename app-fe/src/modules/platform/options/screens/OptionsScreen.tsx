'use client';
import { SlidersHorizontalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Loading } from '@/common/components/feedback/Loading';
import { Section } from '@/common/components/record/Section';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { withSetup } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useCanSetUp } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { BackupPanel } from '../components/BackupPanel';
import { FileAndBackups } from '../components/FileAndBackups';
import { LogicCard } from '../components/LogicCard';
import { OptionRow } from '../components/OptionRow';
import { useOptions } from '../hooks';
import { isChoice } from '../types';

/** What the company sets for all its users, by subject (settings.md). A choice counts at once, for everybody. */
export function OptionsScreen({ search, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations();
  const { data, error, refetch } = useOptions();
  const canSetUp = useCanSetUp();
  const mayChange = can('option:write');
  const panel = useRecordPanel('ADM_SYS_OPT', search);
  if (!data) {
    return error == null ? <Loading />
      : <ReadFailure error={error} onRetry={refetch} />;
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
        <LogicCard />
        <FileAndBackups panel={panel} mayChange={mayChange} />
      </div>
    </ListWithPanel>
  );
}
