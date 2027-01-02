'use client';
import { useLocale } from 'next-intl';
import { type ComponentProps, createContext, type MouseEvent, useContext } from 'react';
import { formatAddress, formatSystem, fromTab, parseAddress, parseLanguage, urlOfTab } from './address';
import { useTabPlace } from './tab-context';
import { useUrls } from './urls';

/** Whose addresses these are: those of an account, by its number in this browser, or those of system administration. */
const SiteContext = createContext<number | 'system'>(0);
export const SiteProvider = SiteContext.Provider;

/**
 * Next follows the History API only after it has put its own functions on `history`, which it does in an effect. Before
 * that a change of the address could leave the screen behind, so the page is loaded instead.
 */
const nextFollows = () => Object.hasOwn(window.history, 'pushState');

/** Changes the address without asking the server; Next keeps usePathname and useSearchParams in step. Going where the user already is adds no step to Back. */
export function pushAddress(address: string) {
  if (address === window.location.pathname + window.location.search) return;
  if (nextFollows()) window.history.pushState(null, '', address);
  else window.location.assign(address);
}

export function replaceAddress(address: string) {
  if (nextFollows()) window.history.replaceState(null, '', address);
  else window.location.replace(address);
}

/** The search in the address of the browser, or null when that is another page than `href`. The screen is drawn a moment after the address changed. */
export function currentSearch(href: string): string | null {
  if (window.location.pathname !== new URL(href, window.location.href).pathname) return null;
  const query = new URLSearchParams(window.location.search).toString();
  return query && `?${query}`;
}

/** A click that the page answers itself. With a key held down it is the browser's: a new tab or window. */
const isPlainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

/**
 * Inside the app a target is `{tab}?{search}`, such as MDM_CMP_PTN_5, never /u/0/vi/partners/5. At /system it is `{page}?{search}`,
 * such as packages?open=5. The rest is added here only, and also which copy of a tab it is.
 */
export function useNavigate() {
  const site = useContext(SiteContext);
  const from = useTabPlace();
  const programs = useUrls();
  const language = parseLanguage(useLocale());
  const href = (target: string) => {
    const { tab, search } = parseAddress(`/${fromTab(target, from)}`);
    return site === 'system' ? formatSystem({ language, page: tab, search }) : formatAddress({ account: site, language, tab: urlOfTab(tab, programs), search });
  };
  return {
    href,
    push: (target: string) => pushAddress(href(target)),
    replace: (target: string) => replaceAddress(href(target)),
  };
}

export function AppLink({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }) {
  const nav = useNavigate();
  return (
    <a
      href={nav.href(href)}
      onClick={(e) => {
        onClick?.(e);
        if (!isPlainClick(e)) return;
        e.preventDefault();
        nav.push(href);
      }}
      {...props}
    />
  );
}
