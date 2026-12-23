import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Only a path on this site, so a crafted link cannot send a user elsewhere after sign-in. */
export function safeRedirect(target: string | undefined): string {
  if (!target?.startsWith('/')) return '/';
  const url = new URL(target, 'http://internal');
  return url.origin === 'http://internal' ? url.pathname.replace(/^\/u\/\d/, '') || '/' : '/';
}
