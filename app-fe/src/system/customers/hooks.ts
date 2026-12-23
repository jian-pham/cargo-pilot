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
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Customer>(`/customers/${id}`), enabled: id !== 'new', gcTime: 0 });

/** Any change of a customer may show in the lists of customers and of tenants. */
function useCustomerChange<V>(change: (input: V) => ReturnType<typeof systemApi.post<Customer>>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (answer) => {
      client.setQueryData([...KEY, 'one', String(answer.data.id)], answer);
      void client.invalidateQueries({ queryKey: [...KEY, 'list'] });
      void client.invalidateQueries({ queryKey: ['system', 'tenants'] });
    },
  });
}

/** Creates without a `customer`, otherwise changes that one. */
export const useSaveCustomer = (customer: Customer | null) => useCustomerChange(({ code, ...rest }: CustomerInput) =>
  (customer ? systemApi.put<Customer>(`/customers/${customer.id}`, { ...rest, version: customer.version }) : systemApi.post<Customer>('/customers', { code, ...rest })));

export const useCustomerState = (id: number) => useCustomerChange((action: 'suspend' | 'activate') => systemApi.post<Customer>(`/customers/${id}/${action}`));
