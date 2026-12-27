import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { type Addressed, parseAddress, parseTab, tabOfUrl } from './address';

const NONE: Addressed[] = [];
const UrlContext = createContext<Addressed[]>(NONE);
/** The programs whose urls the links below it show. */
export const UrlProvider = UrlContext.Provider;
export const useUrls = () => useContext(UrlContext);

/** For the client of the API, which is no component. */
let known = NONE;

/** The code of the program that the address of this window shows, or null. */
export const programHere = () => parseTab(tabOfUrl(parseAddress(location.pathname).tab, known))?.code ?? null;

/** The programs with their urls, and behind them the urls that they had before: one that is changed does not take away the page that a user has open. */
export function useKnownUrls(programs: Addressed[] = NONE): Addressed[] {
  const [seen, setSeen] = useState({ programs, all: programs });
  if (seen.programs !== programs) setSeen({ programs, all: [...programs, ...seen.all.filter((old) => (old.url || old.alias) && !programs.some(({ url, alias }) => url === old.url && alias === old.alias))] });
  // Before the effects of the page, which make its first calls.
  useLayoutEffect(() => { known = seen.all; }, [seen]);
  return seen.all;
}

/** The {tab} that an address stands for. It is found once for each address: when the url is given to another program, the page that is open stays the same one. */
export function useTabOfUrl(url: string, programs: Addressed[]): string {
  const [at, setAt] = useState({ url, tab: url });
  const tab = at.url === url && at.tab !== url ? at.tab : tabOfUrl(url, programs);
  if (at.url !== url || at.tab !== tab) setAt({ url, tab });
  return tab;
}
