import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import { locationListQuery, locationQuery, type LocationSearch } from './queries';
import type { Location, LocationInput } from './types';

/** The page shown stays until the next one has arrived. */
export const useLocationList = (search: LocationSearch) =>
  useQuery({ ...locationListQuery(api.get, search), placeholderData: keepPreviousData });

/** `new` does not exist yet. A record is forgotten when its form closes: an edit must start from the version the backend holds now. */
export const useLocation = (id: string) => useQuery({ ...locationQuery(api.get, id), enabled: id !== 'new', gcTime: 0 });

/** Creates when `id` is null, otherwise changes that record. */
export function useSaveLocation(id: number | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: (body: LocationInput) => (id === null ? api.create<Location>('/locations', body, key) : api.put<Location>(`/locations/${id}`, body)),
    onSuccess: (answer) => {
      client.setQueryData(locationQuery(api.get, String(answer.data.id)).queryKey, answer);
      void client.invalidateQueries({ queryKey: ['locations', 'list'] });
    },
  });
}
