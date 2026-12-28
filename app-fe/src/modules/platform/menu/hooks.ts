'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { roleListQuery } from '../roles/queries';
import { boughtQuery } from './queries';

export const useBoughtPrograms = () => useQuery(boughtQuery(api.get));

/** The roles through whose eyes the menu can be seen, for whoever may see roles. */
export const useRolesToSeeAs = (mayAsk: boolean) => useQuery({ ...roleListQuery(api.get, { q: '', page: 0 }), enabled: mayAsk });
