/** Only a path on this site, so a crafted link cannot send a user elsewhere after sign-in. */
export function safeRedirect(target: string | undefined): string {
  if (!target?.startsWith('/')) return '/';
  const url = new URL(target, 'http://internal');
  return url.origin === 'http://internal' ? url.pathname.replace(/^\/u\/\d/, '') || '/' : '/';
}
