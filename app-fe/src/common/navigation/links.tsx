'use client';
import { useLocale } from 'next-intl';
import { type ComponentProps, createContext, useContext } from 'react';
import { formatAddress, parseAddress, parseLanguage } from './address';

const SlotContext = createContext(0);
export const SlotProvider = SlotContext.Provider;

/**
 * Inside the app a target is `{tab}?{search}`, such as PARTNER_5, never /u/0/vi/PARTNER_5. The rest is added here only.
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
      if (href(target) !== window.location.pathname + window.location.search) window.history.pushState(null, '', href(target));
    },
    replace: (target: string) => window.history.replaceState(null, '', href(target)),
  };
}

export function AppLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  const nav = useNavigate();
  return (
    <a
      href={nav.href(href)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        nav.push(href);
      }}
      {...props}
    />
  );
}
