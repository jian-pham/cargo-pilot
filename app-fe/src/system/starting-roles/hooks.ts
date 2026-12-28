'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { parentOf } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import type { Place, Places } from '@/common/rights/types';
import { systemApi } from '../session/client';
import type { StartingRights, StartingRole } from './types';

const KEY = ['system', 'starting-roles'];
const pathOf = (code: string) => `/starting-roles/${encodeURIComponent(code)}/controls`;

export const useStartingRoles = () => useQuery({ queryKey: [...KEY, 'list'], queryFn: () => systemApi.get<StartingRole[]>('/starting-roles') });

/** Forgotten when its page closes: an edit starts from the version the backend holds now. */
export const useStartingRights = (code: string | null) =>
  useQuery({ queryKey: [...KEY, 'one', code], queryFn: () => systemApi.get<StartingRights>(pathOf(code!)), enabled: code !== null, gcTime: 0 });

/** Where the programs stand in the standard menu. Without the menu the rights are still there, only not below areas and groups. */
export function usePlaces(): Places | undefined {
  const locale = useLocale();
  const { data, isError } = useMenuNodes(systemApi);
  const nodes = data?.data;
  return useMemo(() => {
    if (!nodes) return isError ? new Map() : undefined;
    const level = (node: MenuNode) => ({ code: node.code, name: nameIn(node, locale) });
    return new Map(nodes.flatMap((node): [string, Place][] => {
      const group = node.kind === 'PROGRAM' ? parentOf(nodes, node) : undefined;
      const area = group && parentOf(nodes, group);
      return area ? [[node.code, { area: level(area), group: level(group) }]] : [];
    }));
  }, [nodes, isError, locale]);
}

export function useSaveStartingRights(saved: StartingRights) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (controls: string[]) => systemApi.put<StartingRights>(pathOf(saved.role.code), { controls, version: saved.version }),
    onSuccess: (answer) => { client.setQueryData([...KEY, 'one', saved.role.code], answer); },
  });
}
