'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { api } from '@/common/api/client';
import type { Envelope } from '@/common/api/types';
import { Loading } from '@/common/components/feedback/Loading';
import { Notice } from '@/common/components/feedback/Notice';
import { type FieldSettings, fieldSettings } from './fields';
import { settingsQuery } from './queries';
import { KeptNames, useLabels } from './ScreenNames';
import { type Setup, useSetup } from './setup';
import type { Settings } from './types';

type Props = { place: string; children: (fields: FieldSettings) => ReactNode };

export function FormSettings(props: Props) {
  const setup = useSetup();
  return setup ? <FieldsInSetup setup={setup} {...props} /> : <FieldsAtStart {...props} />;
}

/** While the company sets the fields up, each change is seen at once: the form starts anew. A hidden field is drawn too, or nobody could bring it back. */
function FieldsInSetup({ setup: { values }, place, children }: Props & { setup: Setup }) {
  const { data } = useQuery(settingsQuery(api.get, place));
  return <Fragment key={JSON.stringify(values)}>{children({ ...fieldSettings({ values, choices: data?.data.choices ?? {} }), hidden: () => false })}</Fragment>;
}

/**
 * Asks what the company set for the fields when a form opens, and draws the form with that answer until it closes: a field must not
 * become required, or get another name, while somebody types (AC-14). When asking fails the form is that of the product, and the backend still checks.
 */
function FieldsAtStart({ place, children }: Props) {
  const t = useTranslations('common');
  const client = useQueryClient();
  const query = settingsQuery(api.get, place);
  // Apart from the settings of the list, whose columns may just be on their way to the backend.
  const { data, isError, isFetchedAfterMount } = useQuery({ ...query, queryKey: [...query.queryKey, 'form'], staleTime: 0, gcTime: 0 });
  const [start, setStart] = useState<{ fields: FieldSettings; labels?: Settings['labels']; failed: boolean } | null>(null);
  const labels = useLabels();
  // A form that starts over still finds the answer of the one before it, which may be old.
  if (!start && isFetchedAfterMount) setStart({ fields: fieldSettings(data?.data), labels: data?.data.labels ?? labels, failed: isError });
  // Or the list and the details would show the code of a choice that was added meanwhile. Nothing else is copied, and the rest does not count as newer.
  const choices = isFetchedAfterMount ? data?.data.choices : undefined;
  useEffect(() => {
    if (!choices) return;
    const { queryKey } = settingsQuery(api.get, place);
    client.setQueryData<Envelope<Settings>>(queryKey, (old) => old && { ...old, data: { ...old.data, choices } }, { updatedAt: client.getQueryState(queryKey)?.dataUpdatedAt });
    client.setQueriesData<Envelope<Settings>>({ queryKey: [...queryKey, 'details'] }, (old) => old && { ...old, data: { ...old.data, choices } });
  }, [client, place, choices]);
  if (!start) return <Loading />;
  return (
    <KeptNames labels={start.labels}>
      {start.failed && <Notice tone="warning">{t('fieldsNotLoaded')}</Notice>}
      {children(start.fields)}
    </KeptNames>
  );
}
