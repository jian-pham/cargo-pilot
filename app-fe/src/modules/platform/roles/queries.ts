import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Role, RoleControls } from './types';

export const roleListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({
  queryKey: ['roles', 'list', q, page, size],
  queryFn: () => get<Role[]>('/roles', { q, page, size }),
});

export const roleQuery = (get: Fetcher, id: string) => ({
  queryKey: ['roles', 'one', id],
  queryFn: () => get<RoleControls>(`/roles/${id}/controls`),
});

/** What a new role can choose from. Every role answers with the whole table, and a company always has one: ADMIN stays. */
export const controlsQuery = (get: Fetcher) => ({
  queryKey: ['roles', 'controls'],
  queryFn: async () => {
    const { data: [any] } = await get<Role[]>('/roles', { size: 1 });
    const answer = await get<RoleControls>(`/roles/${any!.id}/controls`);
    return { ...answer, data: { ...answer.data, controls: answer.data.controls.map((control) => ({ ...control, given: false })) } };
  },
});
