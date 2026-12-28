import { create } from 'zustand';
import { notePress } from '@/common/failures/actions';
import { type Action, type Keys, keysInForce } from './actions';
import { keysOf } from './keys';

export { pressed } from './keys';

/**
 * Which keys do what, now. Three layers, the higher one wins: a popup, the screen of the open tab, the whole application.
 * The rules are in app-document/02-design/shortcuts.md.
 */
export type Shortcuts = Partial<Record<Action, () => void>>;
/** `null` is the whole application. */
export type Place = { popup: string | null; tab: string | null };
type Bound = Place & { list: () => Shortcuts; visible: () => boolean };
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

/** The keys of whoever is signed in. Ours, until theirs are known. */
export const useKeys = create<Keys>(() => keysInForce({}));

export type Layer = 'popup' | 'screen' | 'app';
export type Reachable = { layer: Layer; action: Action; run: () => void };

/** What can be done at this moment, the higher layer first, also what has no keys. */
export function reachable(): Reachable[] {
  const top = popups.findLast((popup) => popup.visible());
  const of = (layer: Layer, fits: (entry: Bound) => boolean) =>
    bound.filter((entry) => fits(entry) && entry.visible()).reverse().flatMap((entry) =>
      Object.entries(entry.list()).map(([action, run]) => ({ layer, action: action as Action, run })));
  // A popup covers its screen, so the keys of the screen rest. A question about the whole page must be answered first, so all others do.
  return [
    ...(top ? of('popup', (entry) => entry.popup === top.id) : of('screen', (entry) => entry.popup === null && entry.tab !== null)),
    ...(top?.question ? [] : of('app', (entry) => entry.popup === null && entry.tab === null)),
  ];
}

/** Those of them that have keys. Keys that a higher layer uses are left out below it. */
export function working<T extends { action: Action }>(list: T[], keys: Keys): (T & { keys: string })[] {
  const used = new Set<string>();
  return list.flatMap((entry) => {
    const own = keys[entry.action];
    return own === null || used.has(own) ? [] : (used.add(own), [{ ...entry, keys: own }]);
  });
}

/** The one listener of the application. */
export function listen() {
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    const keys = keysOf(event);
    if (!keys) return;
    const found = working(reachable(), useKeys.getState()).find((entry) => entry.keys === keys);
    // The browser would save the page as a file, which nobody wants here, also where nothing can be saved.
    if (found || keys === 'mod+s') event.preventDefault();
    if (!found) return;
    notePress(found.action);
    found.run();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
