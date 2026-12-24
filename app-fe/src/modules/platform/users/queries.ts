import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { User, UserLimit } from './types';

export const userListQuery = (get: Fetcher, { q, page }: ListSearch, office?: string) => ({
  queryKey: ['users', 'list', q, page, ...(office ? [office] : [])],
  queryFn: () => get<User[]>('/users', { q, page, ...(office && { office }) }),
});

export const userLimitQuery = (get: Fetcher) => ({ queryKey: ['users', 'limit'], queryFn: () => get<UserLimit>('/user-limit') });

export const userQuery = (get: Fetcher, id: string) => ({
  queryKey: ['users', 'one', id],
  queryFn: () => get<User>(`/users/${id}`),
});
