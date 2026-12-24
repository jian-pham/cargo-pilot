import 'server-only';
import { headers } from 'next/headers';
import { type Address, ADDRESS_HEADER, isSystem, languageOf, parseAddress } from './address';

/** The address being rendered. Everything is empty on the sign-in page. */
export const requestAddress = async (): Promise<Address> => parseAddress((await headers()).get(ADDRESS_HEADER) ?? '/');

/** Null on the pages without one in the address, such as the sign-in page. */
export const requestLanguage = async () => languageOf((await headers()).get(ADDRESS_HEADER) ?? '/');

export const onSystemPage = async () => isSystem((await headers()).get(ADDRESS_HEADER) ?? '/');
