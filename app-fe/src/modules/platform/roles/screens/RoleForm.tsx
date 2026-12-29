'use client';
import { useState } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import { parseCopied, parseNth } from '@/common/navigation/address';
import type { ScreenProps } from '@/common/navigation/page';
import { RoleEditor } from '../components/RoleEditor';
import { useRoleControls } from '../hooks';

/** A new role starts empty, or with the rights of the role that its address names. */
export function RoleForm({ id, search, tabKey, can }: ScreenProps) {
  // Saving gives the tab the number of the new role. The form goes on with what it has, so it keeps the source it started with.
  const [startedNew] = useState(id === 'new');
  const [startedFrom, setStartedFrom] = useState(() => parseCopied(search));
  const from = id === 'new' ? parseCopied(search) : startedFrom;
  if (from !== startedFrom) setStartedFrom(from);
  const { data, error, refetch } = useRoleControls(startedNew ? from : id);
  if (!data) return error ? <RecordFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  return <RoleEditor key={from} table={data.data} isNew={startedNew} nth={parseNth(search)} tabKey={tabKey} canWrite={can('role:write')} />;
}
