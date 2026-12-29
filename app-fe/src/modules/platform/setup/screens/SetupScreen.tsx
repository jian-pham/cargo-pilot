'use client';
import { useTranslations } from 'next-intl';
import { type ComponentType, type ReactNode, useState } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { Button } from '@/common/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { useOptions } from '../../options/hooks';
import { SetupMode } from '../components/SetupMode';

type Props = {
  /** The code of the screen. */
  place: string; title: string;
  /** The list, from its own code. */
  list: ReactNode;
  form?: ComponentType;
  onDone: () => void;
};

/** Here a company sets up a screen on the screen itself (02-design/screen-setup.md): a click chooses a field or a column, and the panel says what can be set. */
export function SetupScreen({ onDone, title, ...props }: Props) {
  const t = useTranslations();
  const { data, error, refetch } = useOptions();
  const [view, setView] = useState('list');
  return (
    <Tabs value={view} onValueChange={(next) => setView(String(next))} className="absolute inset-0 gap-0" data-testid="setup">
      <header className="flex shrink-0 flex-wrap items-center gap-4 border-b border-border bg-info-subtle px-6 py-2">
        <h1 className="font-semibold">{t('setup.title', { screen: title })}</h1>
        {props.form && (
          <TabsList>
            <TabsTrigger value="list" data-testid="setup-view-list" className="px-3">{t('setup.list')}</TabsTrigger>
            <TabsTrigger value="form" data-testid="setup-view-form" className="px-3">{t('setup.form')}</TabsTrigger>
          </TabsList>
        )}
        <Button className="ml-auto" data-testid="action-setup-done" onClick={onDone}>{t('setup.done')}</Button>
      </header>
      {data ? <SetupMode {...props} view={view === 'form' ? 'form' : 'list'} subjects={data.data} /> : (
        <div className="p-6">
          {error == null ? <Loading />
            : <ReadFailure error={error} onRetry={refetch} />}
        </div>
      )}
    </Tabs>
  );
}
