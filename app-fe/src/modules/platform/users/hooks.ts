'use client';
import { keepPreviousData, type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import type { MadeLink } from '@/common/components/account/OneTimeLink';
import type { ListSearch, Paging } from '@/common/navigation/address';
import type { Office } from '../offices/types';
import type { Role } from '../roles/types';
import { userLimitQuery, userListQuery, userQuery } from './queries';
import type { NewUser, User, UserInput } from './types';

/** The most rows the backend gives on one page. A company with more roles than that finds none. */
const ALL = 200;

export const useUserList = (search: ListSearch) => useQuery({ ...userListQuery(api.get, search), placeholderData: keepPreviousData });
export const useUsersOfOffice = (office: string, paging: Paging) =>
  useQuery({ ...userListQuery(api.get, { q: '', ...paging }, office), placeholderData: keepPreviousData });
export const useUserLimit = () => useQuery(userLimitQuery(api.get));

/** Forgotten when its form closes: an edit starts from the version the backend holds now. */
export const useUser = (id: string) => useQuery({ ...userQuery(api.get, id), enabled: id !== 'new', gcTime: 0 });

export const useOfficeChoices = (q: string) =>
  useQuery({ queryKey: ['offices', 'choices', q], queryFn: () => api.get<Office[]>('/offices', { q }), placeholderData: keepPreviousData });
export const useRoleChoices = () => useQuery({ queryKey: ['roles', 'choices'], queryFn: () => api.get<Role[]>('/roles', { size: ALL }) });

/** Offices count their users. The context is asked again: the user may be the one who is signed in. */
function refresh(client: QueryClient) {
  for (const queryKey of [['users', 'list'], ['users', 'limit'], ['offices'], ['context']]) void client.invalidateQueries({ queryKey });
}

/** `gcTime` 0: an answer with a link is not kept in memory after its form is closed. */
export function useAddUser() {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: ({ loginId, displayName, email, office, roles, language }: UserInput) =>
      api.create<NewUser>('/users', { loginId: loginId.trim(), displayName, email, office, roles, language }, key),
    onSuccess: ({ data: { user }, meta }) => {
      // The form asks for the new record at once. Without this it would be mounted again, and the link would be lost.
      client.setQueryData(userQuery(api.get, String(user.id)).queryKey, { data: user, meta });
      refresh(client);
    },
    gcTime: 0,
  });
}

export function useChangeUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ saved, input: { displayName, email, office, roles, language, active } }: { saved: User; input: UserInput }) =>
      api.put<User>(`/users/${saved.id}`, { displayName, email: email || null, office, roles, language, active, version: saved.version }),
    onSuccess: (answer) => {
      client.setQueryData(userQuery(api.get, String(answer.data.id)).queryKey, answer);
      refresh(client);
    },
  });
}

/**
 * A link is a change of the user, so the version is read again after it. Not for oneself: the link ended the own session, and the next
 * call would leave the page before the link is copied.
 */
export function usePasswordLink() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number; own: boolean }) => api.post<MadeLink>(`/users/${id}/password-link`),
    onSuccess: (_, { id, own }) => { if (!own) void client.invalidateQueries({ queryKey: userQuery(api.get, String(id)).queryKey }); },
    gcTime: 0,
  });
}
