'use client';
import { useLocale } from 'next-intl';
import { type ComponentProps, createContext, useContext } from 'react';
import { formatAddress, parseAddress, parseLanguage } from './address';

const SlotContext = createContext(0);
export const SlotProvider = SlotContext.Provider;

/**
 * Next follows the History API only after it has put its own functions on `history`, which it does in an effect. Before
 * that a change of the address could leave the screen behind, so the page is loaded instead.
 */
const nextFollows = () => Object.hasOwn(window.history, 'pushState');

/**
 * Inside the app a target is `{tab}?{search}`, such as MDM_CMP_PTN_5, never /u/0/vi/MDM_CMP_PTN_5. The rest is added here only.
 * The History API changes the address without asking the server; Next keeps usePathname and useSearchParams in step.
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
    /** Going where the user already is adds no step to Back. */
    push: (target: string) => {
      if (href(target) === window.location.pathname + window.location.search) return;
      if (nextFollows()) window.history.pushState(null, '', href(target));
      else window.location.assign(href(target));
    },
    replace: (target: string) => {
      if (nextFollows()) window.history.replaceState(null, '', href(target));
      else window.location.replace(href(target));
    },
  };
}

export function AppLink({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }) {
  const nav = useNavigate();
  return (
    <a
      href={nav.href(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        nav.push(href);
      }}
      {...props}
    />
  );
}
