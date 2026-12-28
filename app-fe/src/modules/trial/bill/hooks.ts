'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import type { ListSearch } from '@/common/navigation/address';
import { billListQuery, billQuery } from './queries';
import type { Bill, BillInput, BillStart, CustomerChoice } from './types';

export const useBillList = (search: ListSearch) => useQuery({ ...billListQuery(api.get, search), placeholderData: keepPreviousData });

/** Forgotten when its panel closes: an edit starts from the version the backend holds now. */
export const useBill = (id: string) => useQuery({ ...billQuery(api.get, id), enabled: id !== 'new', gcTime: 0 });

/** Asked again for each new bill: a system administrator may have chosen otherwise meanwhile. */
export const useBillStart = () => useQuery({ queryKey: ['trial-bills', 'start'], queryFn: () => api.get<BillStart>('/trial-bills/start'), staleTime: 0, gcTime: 0 });

/** Asked again each time: the customer may have been added a moment ago, in another tab. */
export const useCustomers = (q: string) =>
  useQuery({ queryKey: ['trial-bills', 'customers', q], queryFn: () => api.get<CustomerChoice[]>('/trial-bills/customers', { q, size: 20 }), staleTime: 0, placeholderData: keepPreviousData });

/** Creates when `id` is null, otherwise changes that bill. */
export function useSaveBill(id: number | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: (body: BillInput) => (id === null ? api.create<Bill>('/trial-bills', body, key) : api.put<Bill>(`/trial-bills/${id}`, body)),
    onSuccess: (answer) => {
      client.setQueryData(billQuery(api.get, String(answer.data.id)).queryKey, answer);
      void client.invalidateQueries({ queryKey: ['trial-bills', 'list'] });
    },
  });
}
