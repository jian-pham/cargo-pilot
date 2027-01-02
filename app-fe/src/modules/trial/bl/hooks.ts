'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import type { ListSearch } from '@/common/navigation/address';
import { blChargesQuery, blListQuery, blOptionsQuery } from './queries';

export const useBls = (search: ListSearch) => useQuery({ ...blListQuery(api.get, search), placeholderData: keepPreviousData });
export const useBlOptions = () => useQuery(blOptionsQuery(api.get));
export const useBlCharges = () => useQuery(blChargesQuery(api.get));
