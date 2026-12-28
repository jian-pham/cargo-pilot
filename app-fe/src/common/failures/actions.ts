import { cleanButton, cleanPath, cleanScreen } from './clean';

export const KINDS = ['open', 'close', 'press', 'call'] as const;
/** What the user did, by our own names. `of` is a screen, a button, or a call without its search. */
export type Action = { kind: (typeof KINDS)[number]; of: string; status?: number };

export const MOST_ACTIONS = 20;
/** In memory only. What users did for good is the history. */
const last: (Action & { at: number })[] = [];

function note(action: Action) {
  last.push({ ...action, at: Date.now() });
  if (last.length > MOST_ACTIONS) last.shift();
}

export const noteScreen = (kind: 'open' | 'close', tab: string) => note({ kind, of: cleanScreen(tab) });
export const notePress = (name: string) => note({ kind: 'press', of: cleanButton(name) });
/** Status 0 stands for no answer. */
export const noteCall = (method: string, path: string, status: number) => note({ kind: 'call', of: `${method.toUpperCase()} ${cleanPath(path)}`, status });

/** The oldest first, each with how many seconds ago it was: the clock of a browser may be wrong. */
export const lastActions = () => last.map(({ at, ...action }) => ({ ...action, ago: Math.max(0, Math.round((Date.now() - at) / 1000)) }));

/** Hears every button that has one of our names, before the page does. Enter on a button is a click too. */
export function watchPresses() {
  const onClick = ({ target }: MouseEvent) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('[data-testid^="action-"], [data-id^="action-row-"]') : null;
    if (button) notePress(button.dataset.testid ?? button.dataset.id ?? '');
  };
  window.addEventListener('click', onClick, true);
  return () => window.removeEventListener('click', onClick, true);
}
