'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { Customer, CustomerInput } from './types';

const KEY = ['system', 'customers'];

export const useCustomers = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<Customer[]>('/customers', query), placeholderData: keepPreviousData });

/** Forgotten when its page closes: an edit starts from the version the backend holds now. */
export const useCustomer = (id: string) =>
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Customer>(`/customers/${id}`), gcTime: 0 });

/** Any change of a customer may show in the lists of customers and of tenants. */
function useCustomerChange<V>(change: (input: V) => ReturnType<typeof systemApi.post<Customer>>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    // Resolves when the lists have it too.
    onSuccess: (answer) => {
      client.setQueryData([...KEY, 'one', String(answer.data.id)], answer);
      void client.invalidateQueries({ queryKey: ['system', 'tenants'] });
      return client.invalidateQueries({ queryKey: [...KEY, 'list'] });
    },
  });
}

/** From the panel. In the list the whole table is saved: `useSaveCustomers`. */
export const useSaveCustomer = () => useCustomerChange(({ customer, input }: { customer: Customer; input: CustomerInput }) =>
  systemApi.put<Customer>(`/customers/${customer.id}`, { ...input, version: customer.version }));

/** Everything or nothing. */
export function useSaveCustomers() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ added, changed }: { added: Customer[]; changed: Customer[] }) => systemApi.post<Customer[]>('/customers/changes', {
      added: added.map(({ code, name, contact }) => ({ code, name, contact: contact || null })),
      changed: changed.map(({ id, name, contact, version }) => ({ id, name, contact: contact || null, version })),
    }),
    // Resolves when the list has it too.
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['system', 'tenants'] });
      void client.invalidateQueries({ queryKey: [...KEY, 'one'] });
      return client.invalidateQueries({ queryKey: [...KEY, 'list'] });
    },
  });
}

export const useCustomerState = (id: number) => useCustomerChange((action: 'suspend' | 'activate') => systemApi.post<Customer>(`/customers/${id}/${action}`));
