import { readAccessToken, refresh } from '../auth/accounts';
import { parseAddress } from '../navigation/address';
import { programHere } from '../navigation/urls';
import { createApi } from './http';
import { resume } from './resume';
import { askWarnings } from './warnings';

const slotOfPage = () => parseAddress(location.pathname).account ?? 0;

/** The client of every tenant screen: the account is the one in the address (ADR 0003). */
export const api = createApi('/api', {
  token: async () => readAccessToken(slotOfPage()) ?? refresh(slotOfPage(), null),
  renew: (rejected) => refresh(slotOfPage(), rejected),
  resume,
  screen: programHere,
  accept: askWarnings,
  leave: () => {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out account
    location.assign(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}&ended=1`);
    return new Promise(() => {});
  },
});
