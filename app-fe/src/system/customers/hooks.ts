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

/** Creates without a `customer`, otherwise changes that one. */
export const useSaveCustomer = () => useCustomerChange(({ customer, input: { code, ...rest } }: { customer: Customer | null; input: CustomerInput }) =>
  (customer ? systemApi.put<Customer>(`/customers/${customer.id}`, { ...rest, version: customer.version }) : systemApi.post<Customer>('/customers', { code, ...rest })));

export const useCustomerState = (id: number) => useCustomerChange((action: 'suspend' | 'activate') => systemApi.post<Customer>(`/customers/${id}/${action}`));
