'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey, useTableSaveKey } from '@/common/api/saveKey';
import type { TableChanges } from '@/common/grid/tableEditing';
import type { ListSearch } from '@/common/navigation/address';
import { demoOptionsQuery, orderListQuery } from './queries';
import type { Order, OrderInput } from './types';
import { inputOf } from './values';

export const useOrders = (search: ListSearch) => useQuery({ ...orderListQuery(api.get, search), placeholderData: keepPreviousData });
export const useDemoOptions = () => useQuery(demoOptionsQuery(api.get));

/** Creates when `id` is null, otherwise changes that order. */
export function useSaveOrder(id: number | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: (body: OrderInput) => (id === null ? api.create<Order>('/demo-orders', body, key) : api.put<Order>(`/demo-orders/${id}`, body)),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['demo-orders', 'list'] }); },
  });
}

export function useDeleteOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: Order) => api.delete(`/demo-orders/${id}?version=${version}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['demo-orders', 'list'] }); },
  });
}

export function useSaveOrders() {
  const client = useQueryClient();
  const key = useTableSaveKey();
  return useMutation({
    mutationFn: ({ changed }: TableChanges<Order>) => api.create<Order[]>('/demo-orders/changes', { changed: changed.map((order) => ({ ...inputOf(order), id: order.id, version: order.version })) }, key),
    // The table is open again once the list has the new values.
    onSuccess: () => client.invalidateQueries({ queryKey: ['demo-orders', 'list'] }),
  });
}
