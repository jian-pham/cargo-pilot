'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useKeepOwn } from '@/common/api/useKeepOwn';
import type { OwnKeys } from '@/common/shortcuts/actions';
import { contextQuery } from './queries';

/** Who is signed in, and what they may open and do. */
export const useAppContext = (options: { refetchOnMount?: boolean } = {}) => useQuery({ ...contextQuery(api.get), ...options });

export const useKeepOwnShortcuts = () => useKeepOwn(contextQuery(api.get).queryKey, 'shortcuts', (body: { shortcuts: OwnKeys }) => api.put('/settings/shortcuts', body));

export const useKeepAnimations = () => useKeepOwn(contextQuery(api.get).queryKey, 'animations', (body: { animations: boolean }) => api.put('/settings/animations', body));
