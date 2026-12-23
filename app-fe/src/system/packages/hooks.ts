'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { Package, PackageInput, Program } from './types';

const KEY = ['system', 'packages'];

export const usePackages = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<Package[]>('/packages', query), placeholderData: keepPreviousData });

/** Forgotten when its page closes: an edit starts from the version the backend holds now. */
export const usePackage = (id: string) =>
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Package>(`/packages/${id}`), enabled: id !== 'new', gcTime: 0 });

export const usePrograms = () => useQuery({ queryKey: ['system', 'programs'], queryFn: () => systemApi.get<Program[]>('/programs') });

/** Creates without a `saved`, otherwise changes that one. A new name also shows in the tenants. */
export function useSavePackage(saved: Package | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ code, ...rest }: PackageInput) =>
      (saved ? systemApi.put<Package>(`/packages/${saved.id}`, { ...rest, version: saved.version }) : systemApi.post<Package>('/packages', { code, ...rest })),
    onSuccess: (answer) => {
      client.setQueryData([...KEY, 'one', String(answer.data.id)], answer);
      void client.invalidateQueries({ queryKey: [...KEY, 'list'] });
      void client.invalidateQueries({ queryKey: ['system', 'tenants'] });
    },
  });
}
