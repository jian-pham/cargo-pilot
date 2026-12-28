'use client';
import { type ComponentType, type ReactNode, useCallback, useMemo, useState } from 'react';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { SetupProvider } from '@/common/settings/setup';
import { TabsContent } from '@/common/ui/tabs';
import { type AnyOption, type ColumnsOption, isChoice, type LabelOption, type OptionSubject, valuesOf } from '../../options/types';
import { useDraft } from '../useDraft';
import { SetupPanel } from './SetupPanel';

const NO_OPTIONS: AnyOption[] = [];
const LABEL = 'label.';

type Props = {
  place: string; list: ReactNode; form?: ComponentType; subjects: OptionSubject[];
  /** Which of the two is shown. */
  view: 'list' | 'form';
};

/** The list or the form of a screen, whose fields and columns can be chosen, and beside it the panel to set them. */
export function SetupMode({ place, list, form: Form, view, subjects }: Props) {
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
    <div className="flex min-h-0 flex-1 @max-3xl:flex-col">
      <SetupProvider value={{
        chosen: name, choose: (next) => { if (canChoose(next)) setChosen({ view, name: next }); }, canChoose, addField, values,
        columns: draft.columns.map((column) => ({ ...column, fixed: fixed.has(column.name) })), arrange: draft.arrange, round: draft.round,
      }}>
        <TabsContent value="list" className="relative min-h-0 min-w-0">{list}</TabsContent>
        {Form && <TabsContent value="form" className="@container min-h-0 min-w-0 overflow-auto p-6"><div className="max-w-lg"><Form /></div></TabsContent>}
      </SetupProvider>
      <SetupPanel place={place} view={view} subjects={subjects} options={options} columns={columns} labels={labels} fields={fields.filter(canChoose)} draft={draft}
        chosen={name} onChoose={(next) => setChosen(next === null ? null : { view, name: next })} />
    </div>
  );
}
