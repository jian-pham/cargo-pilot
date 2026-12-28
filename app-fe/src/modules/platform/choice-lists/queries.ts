import type { Fetcher } from '@/common/api/types';
import type { ChoiceList, ListChoice } from './types';

export const choiceListsQuery = (get: Fetcher) => ({ queryKey: ['choice-lists'], queryFn: () => get<ChoiceList[]>('/choice-lists') });

export const choicesQuery = (get: Fetcher, list: string) => ({ queryKey: ['choices', list], queryFn: () => get<ListChoice[]>(`/choice-lists/${list}/choices`) });
