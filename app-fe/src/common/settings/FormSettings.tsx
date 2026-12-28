'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { api } from '@/common/api/client';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { type FieldSettings, fieldSettings } from './fields';
import { settingsQuery } from './queries';

/**
 * Asks what the company set for the fields when a form opens, and draws the form with that answer until it closes: a field must not
 * become required while somebody types (AC-14). When asking fails the form is that of the product, and the backend still checks.
 */
export function FormSettings({ place, children }: { place: string; children: (fields: FieldSettings) => ReactNode }) {
  const t = useTranslations('common');
  const query = settingsQuery(api.get, place);
  // Apart from the settings of the list, whose columns may just be on their way to the backend.
  const { data, isError, isFetchedAfterMount } = useQuery({ ...query, queryKey: [...query.queryKey, 'form'], staleTime: 0, gcTime: 0 });
  const [start, setStart] = useState<{ fields: FieldSettings; failed: boolean } | null>(null);
  // A form that starts over still finds the answer of the one before it, which may be old.
  if (!start && isFetchedAfterMount) setStart({ fields: fieldSettings(data?.data.values), failed: isError });
  if (!start) return <Loading />;
  return (
    <>
      {start.failed && <Notice tone="warning">{t('fieldsNotLoaded')}</Notice>}
      {children(start.fields)}
    </>
  );
}
