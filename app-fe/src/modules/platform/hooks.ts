'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useKeepShortcuts } from '@/common/shortcuts/useKeepShortcuts';
import { contextQuery } from './queries';

/** Who is signed in, and what they may open and do. */
export const useAppContext = (options: { refetchOnMount?: boolean } = {}) => useQuery({ ...contextQuery(api.get), ...options });

export const useKeepOwnShortcuts = () => useKeepShortcuts(contextQuery(api.get).queryKey, (body) => api.put('/settings/shortcuts', body));
