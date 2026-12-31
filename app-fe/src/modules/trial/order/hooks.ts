'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { type SaveKey, useSaveKey, useTableSaveKey } from '@/common/api/saveKey';
import type { TableChanges } from '@/common/grid/tableEditing';
import type { ListSearch } from '@/common/navigation/address';
import { demoOptionsQuery, orderListQuery } from './queries';
import type { Order, OrderAction, OrderInput } from './types';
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

/** Confirms, issues or cancels an order as it was saved. The same press again after a lost answer gets that answer (ADR 0023), so each action has a key of its own. */
export function useOrderAction() {
  const client = useQueryClient();
  const keys: Record<OrderAction, SaveKey> = { confirm: useSaveKey(), issue: useSaveKey(), cancel: useSaveKey() };
  return useMutation({
    mutationFn: ({ order: { id, version }, action }: { order: Order; action: OrderAction }) => api.create<Order>(`/demo-orders/${id}/${action}?version=${version}`, {}, keys[action]),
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
