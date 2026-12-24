'use client';
import { useLocale } from 'next-intl';
import { type ComponentProps, createContext, type MouseEvent, useContext } from 'react';
import { formatAddress, parseAddress, parseLanguage } from './address';

const SlotContext = createContext(0);
export const SlotProvider = SlotContext.Provider;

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

/** A click that the page answers itself. With a key held down it is the browser's: a new tab or window. */
export const isPlainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

/**
 * Inside the app a target is `{tab}?{search}`, such as MDM_CMP_PTN_5, never /u/0/vi/MDM_CMP_PTN_5. The rest is added here only.
 */
export function useNavigate() {
  const account = useContext(SlotContext);
  const language = parseLanguage(useLocale());
  const href = (target: string) => {
    const { tab, search } = parseAddress(`/${target}`);
    return formatAddress({ account, language, tab, search });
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
