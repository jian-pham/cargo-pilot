/** Accounts signed in on this browser, one per slot, chosen by the address (ADR 0003). localStorage holds the list and the refresh tokens. */
export type Account = { slot: number; tenant: string; loginId: string; displayName: string; refreshToken: string | null };

const KEY = 'cargo-pilot.accounts';

export function listAccounts(): Account[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Account[];
  } catch {
    return [];
  }
}

const listeners = new Set<() => void>();

export function storeAccounts(accounts: Account[]) {
  localStorage.setItem(KEY, JSON.stringify(accounts.sort((a, b) => a.slot - b.slot)));
  listeners.forEach((listener) => listener());
}

/** Tells about every change of the list, also one made in another tab of the browser. */
export function subscribeAccounts(listener: () => void) {
  const other = (event: StorageEvent) => { if (event.key === KEY || event.key === null) listener(); };
  listeners.add(listener);
  window.addEventListener('storage', other);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', other);
  };
}

export function updateAccount(slot: number, change: Partial<Account>) {
  storeAccounts(listAccounts().map((a) => (a.slot === slot ? { ...a, ...change } : a)));
}

/** Takes a signed-out account off the list, which frees its place. */
export const forgetAccount = (slot: number) => storeAccounts(listAccounts().filter((a) => a.slot !== slot || a.refreshToken !== null));
