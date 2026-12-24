'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { PageQuery } from '@/common/api/types';
import { useTab } from '@/common/navigation/tab-context';
import { systemApi } from '../session/client';
import type { LogLine } from './types';

/** Asked for again each time its tab is shown: every change on another page adds a line. */
export function useLog(query: PageQuery) {
  const enabled = useTab()?.active ?? true;
  return useQuery({ queryKey: ['system', 'log', query], queryFn: () => systemApi.get<LogLine[]>('/log', query), placeholderData: keepPreviousData, staleTime: 0, enabled });
}
