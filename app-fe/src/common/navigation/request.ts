import 'server-only';
import { headers } from 'next/headers';
import { type Address, ADDRESS_HEADER, parseAddress } from './address';

/** The address being rendered. Everything is empty on the sign-in page. */
export const requestAddress = async (): Promise<Address> => parseAddress((await headers()).get(ADDRESS_HEADER) ?? '/');
