'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { type ActivitySearch, activityListQuery, activityQuery, historyQuery } from './queries';

export const useActivityList = (search: ActivitySearch) =>
  useQuery({ ...activityListQuery(api.get, search), placeholderData: keepPreviousData });

export const useActivity = (id: number) => useQuery(activityQuery(api.get, id));

/** Asked again each time the panel opens: a save may have added a line. */
export const useHistory = (path: string, page: number) =>
  useQuery({ ...historyQuery(api.get, path, page), placeholderData: keepPreviousData, staleTime: 0, gcTime: 0 });
