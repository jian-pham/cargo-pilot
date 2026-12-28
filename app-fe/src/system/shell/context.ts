'use client';
import { useQuery } from '@tanstack/react-query';
import type { OwnKeys } from '@/common/shortcuts/actions';
import { systemApi } from '../session/client';

/** Where the answer about who is signed in is kept. */
export const CONTEXT = ['system', 'context'];

/** Who is signed in, and what they set for themselves. */
export type SystemUser = { loginId: string; displayName: string; shortcuts: OwnKeys; animations: boolean };

export const useSystemUser = () => useQuery({ queryKey: CONTEXT, queryFn: () => systemApi.get<SystemUser>('/context') });
