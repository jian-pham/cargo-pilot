import type { Fetcher } from '@/common/api/types';
import { toDay } from '@/common/form/date';
import { parseFilters } from '@/common/navigation/address';
import { ACTIONS, type Activity, type ActivityDetail, type Change } from './types';

const FILTERS = ['from', 'to', 'loginId', 'screen', 'action', 'result'] as const;
export type ActivitySearch = ReturnType<typeof parseFilters<(typeof FILTERS)[number]>>;

/** What cannot be a filter is ignored, as in every list. */
export function parseActivitySearch(search: string): ActivitySearch {
  const found = parseFilters(search, FILTERS);
  const day = (value: string) => (toDay(value) ? value : '');
  return { ...found, from: day(found.from), to: day(found.to), action: ACTIONS.some((known) => known === found.action) ? found.action : '' };
}

/** Never reused: every action of anybody adds a line. */
export const activityListQuery = (get: Fetcher, { page, ...filters }: ActivitySearch) => ({
  queryKey: ['activities', 'list', filters, page],
  queryFn: () => get<Activity[]>('/activities', { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), page }),
});

export const activityQuery = (get: Fetcher, id: string) => ({
  queryKey: ['activities', 'one', id],
  queryFn: () => get<ActivityDetail>(`/activities/${id}`),
});

/** `path` is the one of the record's own module, so that module's permission protects it. */
export const historyQuery = (get: Fetcher, path: string, page: number) => ({
  queryKey: ['history', path, page],
  queryFn: () => get<Change[]>(path, { page, size: 20 }),
});
