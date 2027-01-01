'use client';
import { useState } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import { parseNth } from '@/common/navigation/address';
import type { ScreenProps } from '@/common/navigation/page';
import { BlEditor } from '../components/BlEditor';
import { useBl } from '../hooks';

export function BlForm({ id, search, tabKey, can }: ScreenProps) {
  // Saving gives the tab the number of the new one. The form goes on with what it has.
  const [startedNew] = useState(id === 'new');
  const { data, error, refetch } = useBl(startedNew ? null : id);
  if (!startedNew && !data) return error ? <RecordFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  return <BlEditor bl={startedNew ? null : data!.data} nth={parseNth(search)} tabKey={tabKey} canWrite={can('demo-bl:write')} />;
}
