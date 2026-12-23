'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { LogLine } from './types';

/** Never reused: every change on another page adds a line. */
export const useLog = (query: PageQuery) =>
  useQuery({ queryKey: ['system', 'log', query], queryFn: () => systemApi.get<LogLine[]>('/log', query), placeholderData: keepPreviousData, staleTime: 0 });
