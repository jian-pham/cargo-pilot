'use client';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import type { Envelope } from '@/common/api/types';
import { LANGUAGE_NAMES, LANGUAGES } from '@/common/navigation/address';
import { languagesQuery } from './queries';
import type { SupportedLanguage } from './types';

/** Without a token: the same call serves both sites, and pages before the sign-in. */
const get = async <T,>(path: string) => (await axios.get<Envelope<T>>(`/api${path}`)).data;

/** What this frontend has texts for. Shown until the backend has answered, and when it does not. */
const OWN: SupportedLanguage[] = LANGUAGES.map((code, index) => ({ code, name: LANGUAGE_NAMES[code], default: index === 0 }));

/** The languages that the backend supports, in the order to offer them. */
export const useLanguages = (): SupportedLanguage[] => useQuery(languagesQuery(get)).data?.data ?? OWN;
