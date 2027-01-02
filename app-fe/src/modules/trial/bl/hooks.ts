'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import type { ListSearch } from '@/common/navigation/address';
import { blChargesQuery, blListQuery } from './queries';

export const useBls = (search: ListSearch) => useQuery({ ...blListQuery(api.get, search), placeholderData: keepPreviousData });
/** They are there: the gate opens no form without them. */
export const useBlCharges = () => useQuery(blChargesQuery(api.get)).data!.data;
