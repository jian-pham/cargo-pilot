'use client';
import { keepPreviousData, type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSaveKey } from '@/common/api/saveKey';
import type { PageQuery } from '@/common/api/types';
import type { MadeLink } from '@/common/components/account/OneTimeLink';
import { systemApi } from '../session/client';
import type { AdministratorInput, Connection, PackageChoice, SubscriptionInput, Tenant, TenantInput, TenantLogic, TenantRow } from './types';

const KEY = ['system', 'tenants'];
const pathOf = (code: string) => `/tenants/${encodeURIComponent(code)}`;

export const useTenants = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<TenantRow[]>('/tenants', query), placeholderData: keepPreviousData });

/** Forgotten when its page closes: an edit starts from the version the backend holds now. */
export const useTenant = (code: string) =>
  useQuery({ queryKey: [...KEY, 'one', code], queryFn: () => systemApi.get<Tenant>(pathOf(code)), gcTime: 0 });

/** How the system calculates for this tenant (ADR 0036). */
export const useTenantLogic = (code: string, enabled: boolean) =>
  useQuery({ enabled, queryKey: [...KEY, 'logic', code], queryFn: () => systemApi.get<TenantLogic>(`${pathOf(code)}/logic`), gcTime: 0 });

export const usePackageChoices = (q: string) =>
  useQuery({ queryKey: ['system', 'packages', 'choices', q], queryFn: () => systemApi.get<PackageChoice[]>('/packages', { q }), placeholderData: keepPreviousData });

/** Customers and packages count their tenants, and the log has a line for each change. */
function refreshLists(client: QueryClient) {
  for (const key of [[...KEY, 'list'], ['system', 'customers'], ['system', 'packages'], ['system', 'log']]) void client.invalidateQueries({ queryKey: key });
}

/** `gcTime: 0` in this file: what is sent may hold a password, and the answer a link, so neither stays in memory. */
function useTenantChange<V = void>(change: (input: V) => ReturnType<typeof systemApi.post<Tenant>>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    gcTime: 0,
    onSuccess: (answer) => {
      client.setQueryData([...KEY, 'one', answer.data.code], answer);
      refreshLists(client);
    },
  });
}

export function useCreateTenant() {
  const key = useSaveKey();
  return useTenantChange((input: TenantInput) => systemApi.create<Tenant>('/tenants', input, key));
}
export const useSaveTenant = ({ code, version }: Tenant) =>
  useTenantChange((input: { name: string; language: string }) => systemApi.put<Tenant>(pathOf(code), { ...input, version }));
export const useChangeConnection = (code: string) => useTenantChange((input: Connection) => systemApi.put<Tenant>(`${pathOf(code)}/connection`, input));
/** `values` are all that are chosen. The tenant gets another version by it. */
export function useChangeLogic({ code, version }: TenantLogic) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (values: Record<string, string>) => systemApi.put<TenantLogic>(`${pathOf(code)}/logic`, { version, values }),
    onSuccess: (answer) => {
      client.setQueryData([...KEY, 'logic', code], answer);
      void client.invalidateQueries({ queryKey: [...KEY, 'one', code] });
      refreshLists(client);
    },
  });
}
export function useAddSubscription(code: string) {
  const key = useSaveKey();
  return useTenantChange((input: SubscriptionInput) => systemApi.create<Tenant>(`${pathOf(code)}/subscriptions`, input, key));
}
export const useTenantState = (code: string) => useTenantChange((action: 'activate' | 'suspend') => systemApi.post<Tenant>(`${pathOf(code)}/${action}`));

export const useTestConnection = () =>
  useMutation({ mutationFn: (input: Connection) => systemApi.post<null>('/tenants/connection-test', input), gcTime: 0 });

export function useFirstAdministrator(code: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: AdministratorInput) => systemApi.post<MadeLink>(`${pathOf(code)}/first-administrator`, input),
    gcTime: 0,
    onSuccess: () => refreshLists(client),
  });
}
