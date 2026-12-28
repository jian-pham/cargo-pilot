'use client';
import { useTranslations } from 'next-intl';
import { type ComponentType, type ReactNode, useCallback, useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { SetupProvider } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { useOptions } from '../options/hooks';
import { type AnyOption, type ColumnsOption, isChoice, type LabelOption, type OptionSubject, valuesOf } from '../options/types';
import { SetupPanel } from './SetupPanel';
import { useDraft } from './useDraft';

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
  const errorText = useErrorText();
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
      {data ? <Mode {...props} view={view === 'form' ? 'form' : 'list'} subjects={data.data} /> : (
        <div className="p-6">
          {error == null ? <Loading />
            : <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{errorText.message(error)}</Notice>}
        </div>
      )}
    </Tabs>
  );
}

const NO_OPTIONS: AnyOption[] = [];
const LABEL = 'label.';

function Mode({ place, list, form: Form, view, subjects }: Pick<Props, 'place' | 'list' | 'form'> & { view: 'list' | 'form'; subjects: OptionSubject[] }) {
  const options = subjects.find((subject) => subject.place === place)?.options ?? NO_OPTIONS;
  const columns = options.find((option): option is ColumnsOption => option.type === 'columns');
  const labels = useMemo(() => new Map(options.filter((option): option is LabelOption => option.type === 'label').map((option) => [option.name.slice(LABEL.length), option])), [options]);
  const values = useMemo(() => valuesOf(options), [options]);
  const draft = useDraft(place, columns, labels);
  useReportUnsaved(draft.waits);

  const [chosen, setChosen] = useState<{ view: string; name: string } | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const addField = useCallback((name: string) => {
    setFields((now) => [...now, name]);
    return () => setFields((now) => now.filter((other) => other !== name));
  }, []);
  // The same name can be a column and a field, and there are other things to set for each.
  const name = chosen?.view === view ? chosen.name : null;
  const canChoose = (field: string) => labels.has(field) || options.some((option) => isChoice(option) && option.name.startsWith(`field.${field}.`));
  const fixed = new Set(columns?.columns.filter((column) => column.fixed).map((column) => column.name));

  return (
    <div className="flex min-h-0 flex-1">
      <SetupProvider value={{
        chosen: name, choose: (next) => { if (canChoose(next)) setChosen({ view, name: next }); }, canChoose, addField, values,
        columns: draft.columns.map((column) => ({ ...column, fixed: fixed.has(column.name) })), arrange: draft.arrange, round: draft.round,
      }}>
        <TabsContent value="list" className="relative min-w-0">{list}</TabsContent>
        {Form && <TabsContent value="form" className="min-w-0 overflow-auto p-6"><div className="max-w-lg"><Form /></div></TabsContent>}
      </SetupProvider>
      <SetupPanel place={place} view={view} subjects={subjects} options={options} columns={columns} labels={labels} fields={fields.filter(canChoose)} draft={draft}
        chosen={name} onChoose={(next) => setChosen(next === null ? null : { view, name: next })} />
    </div>
  );
}
