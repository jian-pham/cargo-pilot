/**
 * Which keys do what, now. Three layers, the higher one wins: a popup, the screen of the open tab, the whole application.
 * The rules are in app-document/02-design/shortcuts.md.
 */
export type Shortcut = {
  /** Lower case and in this order: `mod+alt+shift+k`. `mod` is Ctrl, and Cmd on a Mac. */
  keys: string;
  /** What it does, for the list of shortcuts, in the user's language. */
  name: string;
  run: () => void;
};
/** `null` is the whole application. */
export type Place = { popup: string | null; tab: string | null };
type Bound = Place & { list: () => Shortcut[]; visible: () => boolean };
type Popup = { id: string; question: boolean; visible: () => boolean };

const bound: Bound[] = [];
const popups: Popup[] = [];
const without = <T>(list: T[], entry: T) => () => { list.splice(list.indexOf(entry), 1); };

export function bind(entry: Bound) {
  bound.push(entry);
  return without(bound, entry);
}
export function openPopup(entry: Popup) {
  popups.push(entry);
  return without(popups, entry);
}

export type Layer = 'popup' | 'screen' | 'app';

/** What works at this moment, the higher layer first. A key that a higher layer uses is left out below it. */
export function current(): { layer: Layer; shortcut: Shortcut }[] {
  const top = popups.findLast((popup) => popup.visible());
  const of = (layer: Layer, fits: (entry: Bound) => boolean) =>
    bound.filter((entry) => fits(entry) && entry.visible()).reverse().flatMap((entry) => entry.list().map((shortcut) => ({ layer, shortcut })));
  // A popup covers its screen, so the keys of the screen rest. A question must be answered first, so all others do.
  const found = [
    ...(top ? of('popup', (entry) => entry.popup === top.id) : of('screen', (entry) => entry.popup === null && entry.tab !== null)),
    ...(top?.question ? [] : of('app', (entry) => entry.popup === null && entry.tab === null)),
  ];
  const used = new Set<string>();
  return found.filter(({ shortcut: { keys } }) => !used.has(keys) && used.add(keys));
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** null for a key that is only being held, or that writes a character. */
export function keysOf(event: KeyboardEvent): string | null {
  if (event.isComposing || event.repeat || event.getModifierState('AltGraph')) return null;
  const mod = isMac() ? event.metaKey : event.ctrlKey;
  const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]') !== null;
  if (!mod && !event.altKey && typing && !/^F\d+$/.test(event.key)) return null;
  // With Alt a Mac gives another character, so the place of the key on the keyboard decides.
  const letter = /^[a-z0-9]$/i.test(event.key) ? event.key : /^(?:Key|Digit)(.)$/.exec(event.code)?.[1] ?? event.key;
  return [mod && 'mod', event.altKey && 'alt', event.shiftKey && 'shift', letter.toLowerCase()].filter(Boolean).join('+');
}

/** As it is written on the keyboard: `Ctrl + S`. */
export const showKeys = (keys: string) =>
  keys.split('+').map((key) => (key === 'mod' ? (isMac() ? '⌘' : 'Ctrl') : key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1))).join(' + ');

/** The one listener of the application. */
export function listen() {
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    const keys = keysOf(event);
    if (!keys) return;
    const found = current().find(({ shortcut }) => shortcut.keys === keys);
    // The browser would save the page as a file, which nobody wants here, also where nothing can be saved.
    if (found || keys === 'mod+s') event.preventDefault();
    found?.shortcut.run();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
