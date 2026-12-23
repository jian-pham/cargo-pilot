'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { contextQuery } from './queries';

/** Who is signed in, and what they may open and do. */
export const useAppContext = (options: { refetchOnMount?: boolean } = {}) => useQuery({ ...contextQuery(api.get), ...options });
