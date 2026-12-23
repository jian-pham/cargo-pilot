'use client';
import { type ComponentProps, createContext, useContext } from 'react';

const SlotContext = createContext(0);
export const SlotProvider = SlotContext.Provider;

/**
 * Inside the app a path has no account: /partners, never /u/0/partners. The prefix is added here only.
 * The History API changes the address without asking the server; Next keeps usePathname in step.
 */
export function useNavigate() {
  const slot = useContext(SlotContext);
  const href = (path: string) => `/u/${slot}${path === '/' ? '' : path}`;
  return {
    href,
    push: (path: string) => window.history.pushState(null, '', href(path)),
    replace: (path: string) => window.history.replaceState(null, '', href(path)),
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
