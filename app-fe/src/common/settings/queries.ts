import type { Fetcher } from '@/common/api/types';
import type { Settings } from './types';

/** `place` is the code of the screen. */
export const settingsQuery = (get: Fetcher, place: string) => ({
  queryKey: ['settings', place],
  queryFn: () => get<Settings>(`/settings/${place}`),
});
